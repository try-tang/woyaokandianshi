'use client';

/* =============================================================================
   君砚影视 · 海报卡（目标站 button.pcard）
   -----------------------------------------------------------------------------
   目标站的卡牌是一个 <button>，里面三块：
     .pcard-img（2:3 竖版 + .pcard-letter 首字占位 + .pcard-score 金色评分）
     .pcard-t  标题（两行截断）
     .pcard-s  副标题（年份 · 地区）
   首字占位永远铺在底层，海报加载成功后再由 z-index 盖上去，所以图片 404
   或防盗链失败时不会出现白块。
   ========================================================================== */

import { useMemo, useState } from 'react';

import { hashHue, letterOf, posterSrc } from '@/lib/jw-format';

export interface JwPosterItem {
  /** LunaTV 的复合 id：source+id；豆瓣条目用 douban:<id> */
  key: string;
  title: string;
  year?: string;
  poster?: string;
  rate?: number | string;
  /** 右上角标签，例如「已完结」「更新至20集」 */
  tag?: string;
  /** 副标题补充（字幕串，例如地区），与年份用 · 连起来 */
  extra?: string;
  /** 点击后去哪 */
  href: string;
}

interface JwPosterProps {
  item: JwPosterItem;
  onClick?: (item: JwPosterItem) => void;
  /** 优先加载（首屏第一排） */
  priority?: boolean;
  /** 横向尺寸由父级 .row-track / grid 决定，这里只兜底 */
  className?: string;
}

export default function JwPoster({
  item,
  onClick,
  priority = false,
  className = '',
}: JwPosterProps) {
  const [broken, setBroken] = useState(false);
  const hue = useMemo(() => hashHue(item.title), [item.title]);
  const src = useMemo(() => posterSrc(item.poster, 300), [item.poster]);
  const rate = Number(item.rate);
  const score = rate > 0 ? rate.toFixed(1) : '';
  const sub = [item.year, item.extra].filter(Boolean).join(' · ');

  return (
    <button
      type='button'
      className={`pcard ${className}`}
      onClick={() => onClick?.(item)}
      title={item.title}
    >
      <div className='pcard-img' style={{ ['--h' as string]: hue }}>
        <div className='pcard-letter'>{letterOf(item.title)}</div>
        {!broken && src ? (
          <img
            src={src}
            alt={item.title}
            loading={priority ? 'eager' : 'lazy'}
            decoding='async'
            onError={() => setBroken(true)}
          />
        ) : null}
        {score ? <span className='pcard-score'>{score}</span> : null}
        {item.tag ? <span className='pcard-tag'>{item.tag}</span> : null}
      </div>
      <div className='pcard-t'>{item.title}</div>
      {sub ? <div className='pcard-s'>{sub}</div> : null}
    </button>
  );
}
