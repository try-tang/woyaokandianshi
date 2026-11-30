import { Suspense } from 'react';

import { CinematicLoadingFallback } from '@/components/CinematicLoadingFallback';
import DoubanView from '@/components/views/DoubanView';

export const metadata = {
  title: '豆瓣分类',
};

interface DoubanRouteProps {
  searchParams?:
    | Promise<{ type?: string; tag?: string }>
    | { type?: string; tag?: string };
}

/**
 * 豆瓣分类页（?type=movie|tv&tag=热门）
 *
 * 目标站没有这么细的分类入口，但 LunaTV 的导航里有「电影 / 剧集 / 动漫 / 综艺」，
 * 这里用目标站同一套视觉承载：.view-head 标题 + .chips-scroll 标签 + 海报网格，
 * 不引入新的视觉语言。
 */
export default async function DoubanPage({ searchParams }: DoubanRouteProps) {
  const params = (await searchParams) || {};
  const type = params.type === 'tv' ? 'tv' : 'movie';
  const tag = typeof params.tag === 'string' ? params.tag : '';

  return (
    <Suspense fallback={<CinematicLoadingFallback />}>
      <DoubanView type={type} initialTag={tag} />
    </Suspense>
  );
}
