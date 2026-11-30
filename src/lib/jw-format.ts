/* =============================================================================
   君砚影视 · 展示层小工具（与目标站 app.js 同名同义）
   -----------------------------------------------------------------------------
   hashHue / ratingStyle / letterOf 这三个函数在目标站里决定了「没有海报时
   长什么样」：渐变兜底色都收在克莱因蓝邻近色域（208–233），靠明度/色相微差
   区分不同片，不会跳出主题。移植时保持数值一致。
   ========================================================================== */

/** 没有海报时的渐变占位色相：208 + (hash % 26) */
export function hashHue(str?: string): number {
  let h = 0;
  const s = String(str || 'x');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return 208 + (h % 26);
}
/** 评分配色：≥9 红、≥8 金、其余绿（搜索 / 详情里的小标签用） */
export function ratingStyle(rating?: number | string): string {
  const r = Number(rating) || 0;
  if (r >= 9)
    return 'background:rgba(255,90,95,.16);color:#ff7a7f;border:1px solid rgba(255,90,95,.4)';
  if (r >= 8)
    return 'background:rgba(255,206,84,.14);color:#ffce54;border:1px solid rgba(255,206,84,.4)';
  return 'background:rgba(79,209,139,.14);color:#4fd18b;border:1px solid rgba(79,209,139,.4)';
}

/** 首字占位：中文取第一个字，空白则问号 */
export function letterOf(title?: string): string {
  const t = String(title || '').trim();
  return t ? t.charAt(0) : '?';
}

/** 海报缩略图：豆瓣图走 LunaTV 的图片代理，避免防盗链（代理不一定支持 w，传了也无害） */
export function posterSrc(url?: string, width = 220): string {
  if (!url) return '';
  return `/api/image-proxy?url=${encodeURIComponent(String(url))}&w=${width}`;
}

/** 分数格式：8 → "8.0"，空 → "" */
export function fmtRate(rate?: number | string): string {
  const n = Number(rate);
  if (!n || !isFinite(n)) return '';
  return n.toFixed(1);
}
