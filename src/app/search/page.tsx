import { Suspense } from 'react';

import { CinematicLoadingFallback } from '@/components/CinematicLoadingFallback';
import SearchView from '@/components/views/SearchView';

export const metadata = {
  title: '搜索',
};

interface SearchRouteProps {
  searchParams?: Promise<{ q?: string }> | { q?: string };
}

/**
 * 搜索页（目标站 #view-search）
 *
 * 目标站只有一个搜索框 + 结果列表；LunaTV 原来的搜索页有两千多行
 * （网盘 / 磁力 / TMDB / YouTube / B站 多模式）。按 B 方案「功能行为全对齐」，
 * 这里换成目标站那套：搜索引导 + 结果列表 + ☆ 收藏。
 *
 * 原实现完整保留在 ./LegacySearchClient.tsx，需要那些高级模式时
 * 把下面一行换成 <LegacySearchClient /> 即可，无需重新写代码。
 */
export default async function SearchPage({ searchParams }: SearchRouteProps) {
  const params = (await searchParams) || {};
  const q = typeof params.q === 'string' ? params.q : '';

  return (
    <Suspense fallback={<CinematicLoadingFallback />}>
      <SearchView initialQuery={q} />
    </Suspense>
  );
}
