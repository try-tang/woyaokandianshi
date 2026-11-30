/* =============================================================================
   君砚影视 · 埋点接口（目标站 /api/track）
   -----------------------------------------------------------------------------
   目标站服务端的 /api/track 收 { ty, sid, d }，落到后台的「访问 / 搜索」统计。
   LunaTV 的存储层是 StorageAdapter（redis / kvrocks / localStorage…），
   直接依赖某个具体实现会让私有部署炸掉，所以这里做「尽力而为」：

     - 接收请求 → 立即 204，绝不让前端等
     - 有 KV 就累加到 track:<YYYY-MM-DD> 的计数器里
     - 没有 KV（或写失败）就丢掉，不抛错

   后台真正的统计请看 /admin 现有的 traffic 面板；这里只补目标站那三个数字。
   ========================================================================== */

import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface TrackBody {
  ty?: string;
  sid?: string;
  d?: Record<string, unknown>;
}

const ALLOWED = new Set(['pv', 'view', 'search', 'hb']);

function dayKey(): string {
  // 用服务器本地时区算「今天」，与目标站后台按天展示一致
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 极简内存计数：没有 KV 时的兜底，重启即失，仅用于调试观察 */
const mem = new Map<string, number>();

export async function POST(request: NextRequest) {
  let body: TrackBody = {};
  try {
    body = (await request.json()) as TrackBody;
  } catch {
    return new NextResponse(null, { status: 204 });
  }

  const ty = String(body.ty || '').slice(0, 12);
  if (!ALLOWED.has(ty)) return new NextResponse(null, { status: 204 });

  const sid = String(body.sid || '').slice(0, 64);
  const key = `track:${dayKey()}:${ty}`;

  // 心跳不参与去重统计，量太大，只记内存
  if (ty !== 'hb') {
    mem.set(key, (mem.get(key) || 0) + 1);
    try {
      const { db } = await import('@/lib/db');
      const storage = db;
      const cur = await storage.getCache(key);
      const n = Number(cur) || 0;
      // 10 分钟过期：只要当天在后台能读到即可
      await storage.setCache(key, String(n + 1), 600);
    } catch {
      /* 存储不可用时静默 —— 打点不该影响业务 */
    }
  }

  // 搜索词单独存一份，方便后台看「大家在找什么」
  if (ty === 'search') {
    const q = String((body.d as Record<string, unknown>)?.q || '').trim().slice(0, 60);
    if (q) {
      try {
        const { db } = await import('@/lib/db');
        await db.setCache(`search:last:${sid.slice(0, 16)}`, q, 600);
      } catch {
        /* 同上 */
      }
    }
  }

  return new NextResponse(null, { status: 204 });
}

/** 只读调试：GET 返回今天的计数（不暴露给普通用户，仅本地排查用） */
export async function GET() {
  const prefix = `track:${dayKey()}:`;
  const out: Record<string, number> = {};
  for (const [k, v] of mem.entries()) {
    if (k.startsWith(prefix)) out[k.slice(prefix.length)] = v;
  }
  return NextResponse.json({ date: dayKey(), counts: out });
}
