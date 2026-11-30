'use client';

/* =============================================================================
   君砚影视 · 横滑片单（目标站 section.row）
   -----------------------------------------------------------------------------
     section.row
       .row-head（h2.row-title>i + button.row-more「更多 ›」）
       .row-track.no-sb（原生横向滚动 + scroll-snap，不做虚拟化、不加左右箭头）
   目标站手机上就是手指划，桌面上也是直接拖 —— 所以这里刻意不实现「悬停出现
   左右圆按钮」，保持和目标站完全一致的观感。
   ========================================================================== */

import { ReactNode } from 'react';

import { FastLink } from './FastLink';

interface JwRowProps {
  title: string;
  /** 「更多 ›」跳到哪；不传则不显示 */
  moreHref?: string;
  moreLabel?: string;
  children: ReactNode;
  /** 加载中：铺三张骨架卡（目标站同款） */
  loading?: boolean;
  /** 空态文案 */
  empty?: string;
  /** 骨架数量 */
  skeletonCount?: number;
}

export function JwRowSkeleton({ count = 6 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div className='pcard sk' key={i} aria-hidden='true'>
          <div className='pcard-img' />
          <div className='sk-line' />
          <div className='sk-line short' />
        </div>
      ))}
    </>
  );
}

export default function JwRow({
  title,
  moreHref,
  moreLabel = '更多 ›',
  children,
  loading = false,
  empty,
  skeletonCount = 6,
}: JwRowProps) {
  const isEmpty = !loading && !children;

  return (
    <section className='row'>
      <div className='row-head'>
        <h2 className='row-title'>
          <i />
          {title}
        </h2>
        {moreHref ? (
          <FastLink className='row-more' href={moreHref}>
            {moreLabel}
          </FastLink>
        ) : null}
      </div>
      <div className='row-track no-sb'>
        {loading ? <JwRowSkeleton count={skeletonCount} /> : children}
        {isEmpty ? <div className='row-empty'>{empty || '这块内容暂时取不到，稍后再试'}</div> : null}
      </div>
    </section>
  );
}
