import { Suspense } from 'react';

import { CinematicLoadingFallback } from '@/components/CinematicLoadingFallback';
import MineView from '@/components/views/MineView';

export const metadata = {
  title: '我的观影',
};

/**
 * 我的页（目标站 #view-mine）
 * 观看记录 / 待看 / 服务区（求片、赞赏、通知、后台…）。
 * 记录以本机 localStorage 为主，云端收藏能连上就合并。
 */
export default function MinePage() {
  return (
    <Suspense fallback={<CinematicLoadingFallback />}>
      <MineView />
    </Suspense>
  );
}
