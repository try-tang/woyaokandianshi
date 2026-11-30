import { Suspense } from 'react';

import { CinematicLoadingFallback } from '@/components/CinematicLoadingFallback';
import RankView from '@/components/views/RankView';

export const metadata = {
  title: '豆瓣榜单',
};

/**
 * 榜单页（目标站 #view-rank）
 * 分组 + 胶囊筛选 + 海报网格，支持 ?list=<key>&page=<n> 直接分享。
 * useSearchParams 需要 Suspense 边界，否则静态预渲染会报错。
 */
export default function RankPage() {
  return (
    <Suspense fallback={<CinematicLoadingFallback />}>
      <RankView />
    </Suspense>
  );
}
