'use client';

/* =============================================================================
   君砚影视 · 路由分组（照目标站的四视图来分）
   -----------------------------------------------------------------------------
   目标站只有 4 个视图（首页 / 搜索 / 榜单 / 我的），靠 #view-* 切换；
   LunaTV 是一堆独立路由。这里负责把 LunaTV 的路由映射回目标站的 tab，
   让顶栏、底部标签栏、我的页的服务区都能按同一套逻辑高亮。

   映射规则（顺序重要，先匹配先生效）：
     / · /douban · /shortdrama · /live · /tvbox · /source-browser → home
     /search                                                   → search
     /release-calendar                                         → rank
     /mine · /favorites · /history · /admin · /play-stats …     → mine
     /play · /tv · /download · /warning · /register …           → null（独立页）
     /tvbox                                                    → home（但这页是设备诊断工具，不是电视模式）
   ========================================================================== */

export type JwView = 'home' | 'search' | 'rank' | 'mine';

export interface TabDef {
  view: JwView;
  label: string;
  href: string;
}

export const JW_TABS: TabDef[] = [
  { view: 'home', label: '首页', href: '/' },
  { view: 'search', label: '搜索', href: '/search' },
  { view: 'rank', label: '榜单', href: '/rank' },
  { view: 'mine', label: '我的', href: '/mine' },
];

/** 这些路由不套目标站的顶栏 / 标签栏（播放页要沉浸，登录页要干净） */
const STANDALONE_ROUTES = [
  '/login',
  '/register',
  '/oidc-register',
  '/warning',
  '/play',
  '/source-test',
  '/tv',
  '/watch-room/screen',
];

const MINE_PREFIXES = [
  '/mine',
  '/favorites',
  '/history',
  '/admin',
  '/play-stats',
  '/crash-logs',
  '/emby',
];

export function isStandalonePath(pathname: string): boolean {
  if (!pathname) return false;
  return STANDALONE_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function viewOfPath(pathname: string): JwView | null {
  if (!pathname) return null;
  if (isStandalonePath(pathname)) return null;
  if (pathname === '/search' || pathname.startsWith('/search/')) return 'search';
  if (pathname === '/rank' || pathname === '/release-calendar') return 'rank';
  if (MINE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return 'mine';
  }
  // 首页聚合视图：豆瓣分类、短剧、直播、TVBox、源浏览器都是「找片」入口
  return 'home';
}

export function hrefOfView(view: JwView): string {
  const found = JW_TABS.find((t) => t.view === view);
  return found ? found.href : '/';
}
