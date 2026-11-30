'use client';

/* =============================================================================
   君砚影视 · localStorage 记录（观看历史 / 待看）
   -----------------------------------------------------------------------------
   目标站把观看记录和待看全放在本机，键名与字段完全照搬：
     jw_history_v1   ：最近观看，最多 100 条，同一部片只留一条，最近看的排最前
     jw_watchlist_v1 ：待看清单，最多 200 条
     jw_sid          ：匿名会话 ID（埋点用）

   LunaTV 后端另有 /api/favorites 与 /api/playrecords（跨设备同步）。这里的
   本机记录不替代它们，只做「目标站体验」的落地：我的页优先读本机记录，
   保证未登录、或后端不可用时也有完整的「我的」页。
   ========================================================================== */

export interface JwHistoryItem {
  id: string;
  title: string;
  year?: string;
  poster?: string;
  cat?: string;
  rating?: number;
  /** 第几集（0 基） */
  ep?: number;
  epName?: string;
  /** 已看秒数 */
  pos?: number;
  /** 总时长秒 */
  dur?: number;
  ts: number;
}

export interface JwWatchItem {
  id: string;
  title: string;
  year?: string;
  poster?: string;
  cat?: string;
  rating?: number;
  ts: number;
}

const HKEY = 'jw_history_v1';
const WKEY = 'jw_watchlist_v1';
const SKEY = 'jw_sid';
const HMAX = 100;
const WMAX = 200;

function lsGet<T>(key: string, def: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return def;
    const parsed = JSON.parse(raw);
    return parsed == null ? def : (parsed as T);
  } catch {
    return def;
  }
}

function lsSet(key: string, val: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    /* 隐私模式 / 配额满：静默失败，不阻断播放 */
  }
}

export function itemKey(it: { id?: string; title?: string } | null | undefined): string {
  if (!it) return '';
  return String(it.id || it.title || '');
}

export function getHistory(): JwHistoryItem[] {
  const list = lsGet<JwHistoryItem[]>(HKEY, []);
  return Array.isArray(list) ? list : [];
}

export function setHistory(list: JwHistoryItem[]) {
  lsSet(HKEY, list.slice(0, HMAX));
}

/** 记一条观看：同片去重、最近置顶、超量截断 */
export function histPut(rec: Partial<JwHistoryItem>) {
  if (!rec || !rec.title) return;
  const list = getHistory();
  const key = itemKey({ id: rec.id, title: rec.title });
  const idx = list.findIndex((x) => itemKey(x) === key);
  if (idx >= 0) list.splice(idx, 1);
  list.unshift({
    id: rec.id || '',
    title: rec.title,
    year: rec.year || '',
    poster: rec.poster || '',
    cat: rec.cat || '',
    rating: rec.rating || 0,
    ep: rec.ep ?? 0,
    epName: rec.epName || '',
    pos: rec.pos ?? 0,
    dur: rec.dur ?? 0,
    ts: Date.now(),
  });
  setHistory(list);
}

export function removeHistory(key: string) {
  setHistory(getHistory().filter((x) => itemKey(x) !== key));
}

export function clearHistory() {
  lsSet(HKEY, []);
}

export function getWatchlist(): JwWatchItem[] {
  const list = lsGet<JwWatchItem[]>(WKEY, []);
  return Array.isArray(list) ? list : [];
}

export function setWatchlist(list: JwWatchItem[]) {
  lsSet(WKEY, list.slice(0, WMAX));
}

export function inWatchlist(it: { id?: string; title?: string } | null | undefined): boolean {
  const key = itemKey(it);
  return !!key && getWatchlist().some((x) => itemKey(x) === key);
}

/** 返回切换后的状态：true = 已在待看 */
export function toggleWatchlist(it: Partial<JwWatchItem>): boolean {
  if (!it || !it.title) return false;
  const list = getWatchlist();
  const key = itemKey({ id: it.id, title: it.title });
  const idx = list.findIndex((x) => itemKey(x) === key);
  if (idx >= 0) {
    list.splice(idx, 1);
    setWatchlist(list);
    return false;
  }
  list.unshift({
    id: it.id || '',
    title: it.title,
    year: it.year || '',
    poster: it.poster || '',
    cat: it.cat || '',
    rating: it.rating || 0,
    ts: Date.now(),
  });
  setWatchlist(list);
  return true;
}

export function removeWatch(key: string) {
  setWatchlist(getWatchlist().filter((x) => itemKey(x) !== key));
}

export function clearWatchlist() {
  lsSet(WKEY, []);
}

/** 匿名会话 ID（目标站同名键，后台看板按它统计在线人数） */
export function sessionId(): string {
  try {
    let s = localStorage.getItem(SKEY);
    if (!s) {
      s = `u${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      localStorage.setItem(SKEY, s);
    }
    return s;
  } catch {
    return 'anon';
  }
}

/** 相对时间：刚刚 / 5 分钟前 / 3 小时前 / 2 天前 / 2026-01-02 */
export function timeAgo(ts?: number): string {
  if (!ts) return '';
  const diff = Date.now() - ts;
  if (diff < 60_000) return '刚刚';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`;
  if (diff < 7 * 86_400_000) return `${Math.floor(diff / 86_400_000)} 天前`;
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}
