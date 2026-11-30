/* =============================================================================
   君砚影视 · 埋点（目标站 /api/track + jw_sid）
   -----------------------------------------------------------------------------
   目标站是纯前端 sendBeacon 打点：
     POST /api/track  { ty, sid, d }
     ty: 'pv' | 'view' | 'search' | 'hb'
     sid: localStorage 里的 jw_sid
     hb: 每分钟一次，只在页面可见时发
   浏览器直接调用 sendBeacon 不会带自定义头，服务端也不需要 cookie 鉴权，
   所以这里是纯客户端极轻实现，失败静默 —— 打点永远不该影响播放。
   ========================================================================== */

import { sessionId } from './jw-storage';

type TrackType = 'pv' | 'view' | 'search' | 'hb';

let hbTimer: ReturnType<typeof setInterval> | null = null;

function beacon(payload: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  try {
    const body = JSON.stringify({ ...payload, sid: sessionId() });
    const url = '/api/track';
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      const ok = navigator.sendBeacon(url, blob);
      if (ok) return;
    }
    void fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* 打点失败不打扰用户 */
  }
}

/** 通用打点 */
export function track(ty: TrackType, d?: Record<string, unknown>) {
  beacon({ ty, d: d || {} });
}

/** 页面浏览 */
export function trackPageView(path: string) {
  track('pv', { p: path, ref: typeof document !== 'undefined' ? document.referrer : '' });
}

/** 切视图 / 路由 */
export function trackView(path: string) {
  track('view', { p: path });
}

/** 搜索词 */
export function trackSearch(q: string) {
  track('search', { q, p: '/search' });
}

/** 心跳：每分钟一次，仅页面可见时。重复调用不会叠加。 */
export function startHeartbeat() {
  if (typeof window === 'undefined' || hbTimer) return;
  hbTimer = setInterval(() => {
    if (document.visibilityState === 'visible') track('hb');
  }, 60_000);
}

export function stopHeartbeat() {
  if (hbTimer) {
    clearInterval(hbTimer);
    hbTimer = null;
  }
}
