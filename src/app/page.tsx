/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/exhaustive-deps, no-console */

import { Suspense } from 'react';

import { CinematicLoadingFallback } from '@/components/CinematicLoadingFallback';
import HomeView from '@/components/views/HomeView';

/**
 * 首页（目标站 #view-home）
 *
 * 目标站首页就三块：大 banner 轮播 + 三条横滑片单 + 页脚，没有任何服务端
 * 个性化逻辑。所以这里不再读 HomePageConfig、不再预取：
 *   - 轮播和三条片单由 HomeView 各自请求 /api/douban（浏览器端）
 *   - 谁先回来谁先渲染，首屏不等全量数据
 */
export default function Home() {
  return (
    <Suspense fallback={<CinematicLoadingFallback />}>
      <HomeView />
    </Suspense>
  );
}
