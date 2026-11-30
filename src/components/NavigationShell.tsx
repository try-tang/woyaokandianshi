'use client';

/* =============================================================================
   君砚影视 · 导航壳（顶栏 + 底部标签栏 + 页脚 + 埋点）
   -----------------------------------------------------------------------------
   目标站只有一个 header.topbar + nav.tabbar，靠切换 #view-* 换内容；
   LunaTV 是多路由，所以这里把导航做成全局常驻：

     <TopBar />       logo / 首页 搜索 榜单 我的 / 搜索框 / 日期 / ↻ ✦ ⚙
     <BottomTabs />   手机底部 4 个 tab

   播放页 / 登录页 这类需要沉浸的路由不渲染导航（isStandalonePath）。

   同时承担目标站 app.js init() 里的两件事：
     - 首次进入打 pv，路由变化打 view
     - 启动每分钟心跳
   ========================================================================== */

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { isAIRecommendFeatureDisabled } from '@/lib/ai-recommend.client';
import { startHeartbeat, stopHeartbeat, trackPageView, trackView } from '@/lib/jw-track';
import { isStandalonePath } from '@/lib/jw-view';

import AIRecommendModal from './AIRecommendModal';
import BottomTabs, { useBottomBarGuard } from './BottomTabs';
import SiteFooter from './SiteFooter';
import TopBar from './TopBar';

export default function NavigationShell() {
  const pathname = usePathname() || '/';
  const [showAI, setShowAI] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  const firstRef = useRef(true);

  // 底部工具条遮挡 → --vv-gap（目标站 initBottomBarGuard）
  useBottomBarGuard();

  useEffect(() => {
    try {
      setAiEnabled(!isAIRecommendFeatureDisabled());
    } catch {
      setAiEnabled(false);
    }
  }, []);

  // 打点：首屏 pv，之后每次路由切换 view；心跳全程只起一次
  useEffect(() => {
    if (firstRef.current) {
      firstRef.current = false;
      trackPageView(pathname);
      startHeartbeat();
    } else {
      trackView(pathname);
    }
  }, [pathname]);

  useEffect(() => () => stopHeartbeat(), []);

  if (isStandalonePath(pathname)) return null;

  return (
    <>
      <TopBar
        showAI={aiEnabled}
        onAI={() => setShowAI(true)}
        onShuffle={() => window.dispatchEvent(new CustomEvent('jw:shuffle'))}
      />
      <BottomTabs />
      <SiteFooter />
      <AIRecommendModal isOpen={showAI} onClose={() => setShowAI(false)} />
    </>
  );
}
