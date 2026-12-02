'use client';

/* =============================================================================
   君砚影视 · 底部标签栏（目标站 nav.tabbar）
   -----------------------------------------------------------------------------
   手机四个 tab：首页 / 搜索 / 榜单 / 我的，各带一个内联 SVG（与目标站同一套
   线性图标：stroke-width 1.9、"none" 填充）。选中态文字转白、图标转品牌蓝并
   带一圈蓝色辉光。≥900px 由 CSS 隐藏，改由顶栏 .topnav 接管。

   底部还会抬起来避开手机浏览器自带工具条：用 visualViewport 量出遮挡高度，
   写进 --vv-gap（目标站同款兜底）。
   ========================================================================== */

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import type { JSX } from 'react';

import { JW_TABS, viewOfPath } from '@/lib/jw-view';

import { FastLink } from './FastLink';

const ICONS: Record<string, JSX.Element> = {
  home: (
    <svg
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
    >
      <path d='M3.5 10.4 12 3.5l8.5 6.9V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z' />
    </svg>
  ),
  search: (
    <svg
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
      aria-hidden='true'
    >
      <circle cx='11' cy='11' r='7' />
      <path d='M20 20l-3.6-3.6' />
    </svg>
  ),
  rank: (
    <svg
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
    >
      <path d='M6 20V11M12 20V4M18 20v-6' />
    </svg>
  ),
  mine: (
    <svg
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
    >
      <circle cx='12' cy='8' r='3.6' />
      <path d='M4.5 20.5c.6-4 3.8-6.2 7.5-6.2s6.9 2.2 7.5 6.2' />
    </svg>
  ),
};

/**
 * iOS Safari / Chrome、QQ、UC 这类把工具条放在屏幕底部的浏览器，布局视口会一直
 * 延伸到屏幕最底下，于是 position:fixed;bottom:0 的标签栏正好压在工具条下面。
 * 这里量出底部被盖住的像素写进 --vv-gap。桌面 / 工具条在顶部的浏览器恒为 0。
 */
export function useBottomBarGuard() {
  useEffect(() => {
    const root = document.documentElement;
    const vv = window.visualViewport;
    if (!vv) return;

    let raf = 0;
    let last = -1;
    const apply = () => {
      raf = 0;
      const hidden = window.innerHeight - (vv.height + Math.max(0, vv.offsetTop || 0));
      let gap = hidden > 1 ? Math.round(hidden) : 0;
      const cap = Math.round(window.innerHeight * 0.5); // 键盘弹起最多抬半屏
      if (gap > cap) gap = cap;
      if (gap === last) return;
      last = gap;
      root.style.setProperty('--vv-gap', `${gap}px`);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };

    vv.addEventListener('resize', schedule);
    vv.addEventListener('scroll', schedule);
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    apply();

    return () => {
      vv.removeEventListener('resize', schedule);
      vv.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
}

export default function BottomTabs() {
  const pathname = usePathname() || '/';
  const view = viewOfPath(pathname);

  return (
    <nav className='tabbar' aria-label='主导航'>
      {JW_TABS.map((tab) => (
        <FastLink
          key={tab.view}
          href={tab.href}
          className={`view-tab${view === tab.view ? ' active' : ''}`}
          aria-label={tab.label}
        >
          {ICONS[tab.view]}
          <span>{tab.label}</span>
        </FastLink>
      ))}
    </nav>
  );
}
