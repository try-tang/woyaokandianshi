'use client';

/* =============================================================================
   君砚影视 · 站点状态探针
   -----------------------------------------------------------------------------
   目标站的前端是「单文件 SPA + 同一个 /api/config 一把梭」，登录态由后端
   cookie 决定；而 LunaTV 是服务端渲染 + 登录墙。

   为了让顶栏 / 我的页 / 服务区能做到「该显示才显示」，这里提供一个极小的
   客户端探针：
     - 拉 /api/server-config 看站点名与功能开关；
     - 用 /api/favorites 探一次登录态（401 = 未登录），登录墙下不打扰用户；
     - 探针结果按 sessionStorage 缓存 5 分钟，避免每次切视图都打接口。
   ========================================================================== */

import { useEffect, useState } from 'react';

export interface SiteProbe {
  /** 站点名（后端配置优先，其次 env，最后兜底） */
  siteName: string;
  /** 登录用户名；未登录为 null */
  username: string | null;
  /** 是否管理员（role=admin/owner） */
  isAdmin: boolean;
  /** 是否已启用直播 */
  enableLive: boolean;
  /** 探针是否已经跑完（无论成功失败） */
  ready: boolean;
}

const CACHE_KEY = 'jw_site_probe_v1';
const CACHE_TTL = 5 * 60 * 1000;

const DEFAULT_SITE_NAME = 'LunaTV';

const initial: SiteProbe = {
  siteName: DEFAULT_SITE_NAME,
  username: null,
  isAdmin: false,
  enableLive: false,
  ready: false,
};

function readCache(): SiteProbe | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts: number; data: SiteProbe };
    if (!parsed || Date.now() - parsed.ts > CACHE_TTL) return null;
    return { ...parsed.data, ready: true };
  } catch {
    return null;
  }
}

function writeCache(data: SiteProbe) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    /* 隐私模式下 sessionStorage 会抛错，忽略即可 */
  }
}

/** 读 cookie 里的登录信息：LunaTV 把 username/role 明文塞在 user_auth 里 */
function readAuthCookie(): { username: string | null; isAdmin: boolean } {
  if (typeof document === 'undefined') return { username: null, isAdmin: false };
  try {
    const hit = document.cookie
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('user_auth=') || c.startsWith('auth='));
    if (!hit) return { username: null, isAdmin: false };
    const raw = decodeURIComponent(hit.slice(hit.indexOf('=') + 1));
    const data = JSON.parse(raw);
    const username: string | null = data?.username || null;
    const role = data?.role;
    return { username, isAdmin: role === 'admin' || role === 'owner' };
  } catch {
    return { username: null, isAdmin: false };
  }
}

/** 全局只跑一次探针，多个组件共享同一个 promise */
let probePromise: Promise<SiteProbe> | null = null;

async function runProbe(): Promise<SiteProbe> {
  const cached = readCache();
  if (cached) return cached;

  const { username, isAdmin } = readAuthCookie();
  let siteName = process.env.NEXT_PUBLIC_SITE_NAME || DEFAULT_SITE_NAME;
  let enableLive = false;

  try {
    const res = await fetch('/api/server-config?key=SiteConfig', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      const cfg = data?.value ?? data;
      if (cfg && typeof cfg === 'object') {
        if (typeof cfg.SiteName === 'string' && cfg.SiteName.trim()) {
          siteName = cfg.SiteName.trim();
        }
        enableLive = cfg.EnableWebLive === true;
      }
    }
  } catch {
    /* 离线 / 未登录：保留 env 兜底 */
  }

  // 用 favorites 探一次登录态：401 说明掉了，需要跳登录（由后端中间件兜底）
  let alive = !!username;
  if (alive) {
    try {
      const res = await fetch('/api/favorites', { cache: 'no-store' });
      alive = res.status !== 401;
    } catch {
      alive = true; // 网络抖动别把人踢下线
    }
  }

  const result: SiteProbe = {
    siteName,
    username: alive ? username : null,
    isAdmin: alive ? isAdmin : false,
    enableLive,
    ready: true,
  };
  writeCache(result);
  return result;
}

export function useSiteProbe(): SiteProbe {
  const [probe, setProbe] = useState<SiteProbe>(initial);

  useEffect(() => {
    let mounted = true;
    probePromise = probePromise || runProbe();
    probePromise
      .then((data) => {
        if (mounted) setProbe(data);
      })
      .catch(() => {
        if (mounted) setProbe({ ...initial, ready: true });
      });
    return () => {
      mounted = false;
    };
  }, []);

  return probe;
}

/** 需要「手动刷新站点信息」时调用（比如改完配置回前台） */
export function invalidateSiteProbe() {
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {
    /* ignore */
  }
  probePromise = null;
}
