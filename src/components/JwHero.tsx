'use client';

/* =============================================================================
   君砚影视 · 首页大 banner 轮播（目标站 section.hero）
   -----------------------------------------------------------------------------
   目标站首页顶部是一屏高的轮播：.hero-track 里两张 .hero-slide（今日电影 /
   今日剧集），靠原生横向滚动 + scroll-snap 实现，桌面才有左右箭头。
   每张 slide 的内容：
     .hero-fb（首字兜底渐变）→ img.hero-img → .hero-shade 遮罩
     → .hero-info（.hero-badge 今日电影 + .hero-title + .hero-meta + .hero-btns）
   ========================================================================== */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { hashHue, letterOf, posterSrc } from '@/lib/jw-format';

export interface JwHeroItem {
  key: string;
  title: string;
  kind: 'movie' | 'tv';
  year?: string;
  poster?: string;
  rate?: number | string;
  genres?: string[];
  /** 点击「立即播放」 */
  onPlay: () => void;
  /** 是否已在待看 */
  faved?: boolean;
  /** 点击☆待看 */
  onToggleFav?: () => void;
}

interface JwHeroProps {
  items: JwHeroItem[];
  /** 自动轮播间隔，0 = 不自动 */
  interval?: number;
}

const DOTS_CHEVRON_L = (
  <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
    <path d='M15 5l-7 7 7 7' />
  </svg>
);
const DOTS_CHEVRON_R = (
  <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
    <path d='M9 5l7 7-7 7' />
  </svg>
);

function Slide({ item }: { item: JwHeroItem }) {
  const [broken, setBroken] = useState(false);
  const hue = useMemo(() => hashHue(item.title), [item.title]);
  const src = useMemo(() => posterSrc(item.poster, 900), [item.poster]);
  const rate = Number(item.rate);
  const score = rate > 0 ? rate.toFixed(1) : '—';
  const genres = (item.genres || []).slice(0, 3).join(' · ');

  return (
    <div className='hero-slide' data-kind={item.kind}>
      <div className='hero-fb' style={{ ['--h' as string]: hue }}>
        <span>{letterOf(item.title)}</span>
      </div>
      {!broken && src ? (
        <img
          className='hero-img'
          src={src}
          alt={item.title}
          referrerPolicy='no-referrer'
          onError={() => setBroken(true)}
        />
      ) : null}
      <div className='hero-shade' />
      <div className='hero-info'>
        <span className='hero-badge'>{item.kind === 'tv' ? '今日剧集' : '今日电影'}</span>
        <h2 className='hero-title'>{item.title}</h2>
        <div className='hero-meta'>
          {item.year ? <span>{item.year}</span> : null}
          {genres ? (
            <>
              <i className='dot' />
              <span>{genres}</span>
            </>
          ) : null}
          <i className='dot' />
          <span className='hero-score'>★ {score}</span>
        </div>
        <div className='hero-btns'>
          <button className='btn-play' type='button' onClick={item.onPlay}>
            ▶ 立即播放
          </button>
          {item.onToggleFav ? (
            <button
              className={`btn-fav${item.faved ? ' on' : ''}`}
              type='button'
              onClick={item.onToggleFav}
            >
              {item.faved ? '★ 已在待看' : '☆ 待看'}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function JwHero({ items, interval = 8000 }: JwHeroProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const count = items.length;

  const syncDots = useCallback(() => {
    const el = trackRef.current;
    if (!el || !el.clientWidth) return;
    const next = Math.round(el.scrollLeft / el.clientWidth);
    setIdx((prev) => (prev === next ? prev : Math.min(Math.max(next, 0), count - 1)));
  }, [count]);

  const go = useCallback(
    (i: number) => {
      const el = trackRef.current;
      if (!el || !count) return;
      const target = ((i % count) + count) % count;
      el.scrollTo({ left: target * el.clientWidth, behavior: 'smooth' });
      setIdx(target);
    },
    [count],
  );

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    stop();
    if (!interval || count < 2) return;
    // 用户动手划的时候不抢：滚动结束 8 秒后再接着轮播
    timerRef.current = setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      const cur = el.clientWidth ? Math.round(el.scrollLeft / el.clientWidth) : 0;
      go(cur + 1);
    }, interval);
  }, [count, go, interval, stop]);

  useEffect(() => {
    start();
    return stop;
  }, [start, stop]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onScroll = () => syncDots();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', syncDots);
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', syncDots);
    };
  }, [syncDots]);

  if (!count) {
    return (
      <section className='hero'>
        <div className='hero-empty'>暂无推荐数据</div>
      </section>
    );
  }

  return (
    <section className='hero'>
      <div className='hero-track no-sb' ref={trackRef}>
        {items.map((item) => (
          <Slide key={item.key} item={item} />
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            className='hero-arrow prev'
            type='button'
            aria-label='上一张'
            onClick={() => {
              go(idx - 1);
              stop();
            }}
          >
            {DOTS_CHEVRON_L}
          </button>
          <button
            className='hero-arrow next'
            type='button'
            aria-label='下一张'
            onClick={() => {
              go(idx + 1);
              stop();
            }}
          >
            {DOTS_CHEVRON_R}
          </button>
          <div className='hero-dots'>
            {items.map((item, i) => (
              <button
                key={item.key}
                type='button'
                className={`hero-dot${i === idx ? ' on' : ''}`}
                aria-label={`第 ${i + 1} 张`}
                onClick={() => {
                  go(i);
                  stop();
                }}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
