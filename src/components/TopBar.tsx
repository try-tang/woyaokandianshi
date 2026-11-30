'use client';

/* =============================================================================
   君砚影视 · 顶栏（目标站 header.topbar）
   -----------------------------------------------------------------------------
   结构逐项对齐 carefreestars.dynv6.net：
     .topbar > .tb-in
       .tb-logo（.tb-mark 站点首字方块 + .tb-name 站点名）
       nav.topnav（首页 / 搜索 / 榜单 / 我的 —— 桌面才显示）
       button.tb-search（长得像输入框，点了去搜索页）
       span.tb-date（宽屏显示今天的日期）
       .tb-right（↻ 换一部 / 搜索 / ⚙ / ⚙ 后台）
   滚过 banner 就加 .is-solid 变实心毛玻璃；非首页常实心。
   ========================================================================== */

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useSiteProbe } from '@/hooks/useSiteProbe';
import { JW_TABS, viewOfPath } from '@/lib/jw-view';

import { FastLink } from './FastLink';
import { useSite } from './SiteProvider';

interface TopBarProps {
  /** 点击「↻ 换一部」：由首页注入「随机换一部片子」 */
  onShuffle?: () => void;
  /** 打开搜索浮层（在搜索页里是聚焦输入框） */
  onSearch?: () => void;
  /** 打开播放设置面板 */
  onSettings?: () => void;
  /** 打开 AI 推荐 */
  onAI?: () => void;
  showAI?: boolean;
}

const SEARCH_SVG = (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth='2'
    strokeLinecap='round'
    aria-hidden='true'
  >
    <circle cx='11' cy='11' r='7' />
    <path d='M20 20l-3.6-3.6' />
  </svg>
);

function todayLabel() {
  const d = new Date();
  const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
  return `${d.getMonth() + 1}月${d.getDate()}日 ${week}`;
}

export default function TopBar({
  onShuffle,
  onSearch,
  onSettings,
  onAI,
  showAI = false,
}: TopBarProps) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { siteName: fallbackName } = useSite();
  const probe = useSiteProbe();
  const [solid, setSolid] = useState(false);

  const siteName = probe.siteName || fallbackName || 'LunaTV';
  const view = viewOfPath(pathname);
  const mark = siteName.trim().charAt(0) || '影';

  useEffect(() => {
    const sync = () => {
      // 首页滚动前透明压在 banner 上；其他页常实心（目标站同款行为）
      setSolid(view !== 'home' || window.scrollY > 12);
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [view]);

  const goSearch = () => {
    if (onSearch) {
      onSearch();
      return;
    }
    router.push('/search');
  };

  return (
    <header className={`topbar${solid ? ' is-solid' : ''}`} id='topbar'>
      <div className='tb-in'>
        <FastLink href='/' className='tb-logo' aria-label='回首页'>
          <span className='tb-mark'>{mark}</span>
          <span className='tb-name'>{siteName}</span>
        </FastLink>

        <nav className='topnav'>
          {JW_TABS.map((tab) => (
            <FastLink
              key={tab.view}
              href={tab.href}
              className={`view-tab${view === tab.view ? ' active' : ''}`}
            >
              {tab.label}
            </FastLink>
          ))}
        </nav>

        <button className='tb-search' type='button' onClick={goSearch}>
          {SEARCH_SVG}
          <span>搜索片名、演员、短剧</span>
        </button>

        <span className='tb-date'>{todayLabel()}</span>

        <div className='tb-right'>
          {showAI && (
            <button
              className='tb-ico'
              type='button'
              title='AI 荐片'
              aria-label='AI 荐片'
              onClick={onAI}
            >
              ✦
            </button>
          )}
          {onSettings && (
            <button
              className='tb-ico'
              type='button'
              title='播放设置'
              aria-label='播放设置'
              onClick={onSettings}
            >
              ⚙
            </button>
          )}
          {onShuffle && (
            <button
              className='tb-ico'
              type='button'
              title='换一部'
              aria-label='换一部'
              onClick={onShuffle}
            >
              ↻
            </button>
          )}
          <FastLink
            href='/admin'
            className='tb-ico'
            aria-label='管理员后台'
          >
            <svg
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth='1.9'
              strokeLinecap='round'
              strokeLinejoin='round'
              width='17'
              height='17'
              aria-hidden='true'
            >
              <circle cx='12' cy='12' r='3.2' />
              <path d='M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.24.6.83 1 1.47 1H21a2 2 0 1 1 0 4h-.09c-.64 0-1.23.4-1.51 1z' />
            </svg>
          </FastLink>
        </div>
      </div>
    </header>
  );
}
