/* eslint-disable react-hooks/exhaustive-deps, no-console */

'use client';

import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  getShortDramaCategories,
  getShortDramaList,
} from '@/lib/shortdrama.client';
import { cleanExpiredCache } from '@/lib/shortdrama-cache';
import { ShortDramaCategory, ShortDramaItem } from '@/lib/types';

import PageLayout from '@/components/PageLayout';
import ShortDramaCard from '@/components/ShortDramaCard';
import VirtualGrid from '@/components/VirtualGrid';

const PAGE_SIZE = 20;

// 虚拟网格的外层网格类：.rank-grid 负责列数（3/4/6/7），这里只补行间距
const GRID_CLASS = 'rank-grid';

// Query Options 工厂函数
// 注意：上游 API 不支持搜索，搜索只在已加载的数据里本地过滤，不参与 queryKey
const shortDramaListOptions = (selectedCategory: number | null) =>
  infiniteQueryOptions({
    queryKey: ['shortdramas', selectedCategory],
    queryFn: async ({ pageParam = 1 }) => {
      if (selectedCategory) {
        return await getShortDramaList(selectedCategory, pageParam, PAGE_SIZE);
      }
      return { list: [], hasMore: false };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.hasMore ? allPages.length + 1 : undefined;
    },
    enabled: !!selectedCategory,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

// 手写卡：与 JwPoster 完全一致地使用 pcard 系列类名（无海报时显示首字占位）
const hueOf = (str: string) => {
  let h = 0;
  const s = String(str || 'x');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return 208 + (h % 26);
};

const letterOf = (str?: string) => {
  const t = String(str || '').trim();
  return t ? t.charAt(0) : '?';
};

interface DramaPosterProps {
  drama: ShortDramaItem;
  onClick: () => void;
}

function DramaPoster({ drama, onClick }: DramaPosterProps) {
  const hue = hueOf(drama.name);
  const score = Number(drama.vote_average) > 0 ? Number(drama.vote_average).toFixed(1) : '';
  const tag = drama.episode_count > 1 ? `${drama.episode_count} 集` : '';

  return (
    <div className='pcard' role='link' tabIndex={0} onClick={onClick}>
      <div className='pcard-img' style={{ ['--h' as string]: hue }}>
        <div className='pcard-letter'>{letterOf(drama.name)}</div>
        {drama.cover ? (
          <img
            src={`/api/image-proxy?url=${encodeURIComponent(drama.cover)}`}
            alt={drama.name}
            loading='lazy'
            decoding='async'
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : null}
        {score ? <span className='pcard-score'>{score}</span> : null}
        {tag ? <span className='pcard-tag'>{tag}</span> : null}
      </div>
      <div className='pcard-t'>{drama.name}</div>
      {drama.author ? <div className='pcard-s'>{drama.author}</div> : null}
    </div>
  );
}

export default function ShortDramaPage() {
  const [categories, setCategories] = useState<ShortDramaCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [useVirtualization, setUseVirtualization] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('useShortDramaVirtualization');
      return saved !== null ? JSON.parse(saved) : true;
    }
    return true;
  });

  // 使用 useInfiniteQuery 替代手动状态管理
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery(shortDramaListOptions(selectedCategory));

  // 扁平化所有页面的数据
  const allDramas = useMemo(
    () => data?.pages.flatMap((page) => page.list) ?? [],
    [data],
  );

  // 本地搜索：只在当前分类已加载的数据里按名称过滤
  const trimmedQuery = searchQuery.trim();
  const isSearchMode = trimmedQuery.length > 0;
  const filteredDramas = useMemo(() => {
    if (!isSearchMode) return allDramas;
    const keyword = trimmedQuery.toLowerCase();
    return allDramas.filter((drama) =>
      drama.name?.toLowerCase().includes(keyword),
    );
  }, [allDramas, isSearchMode, trimmedQuery]);

  // 加载完成后如果当前分类是空的，自动跳到下一个有内容的分类
  useEffect(() => {
    if (
      isLoading ||
      isSearchMode ||
      !selectedCategory ||
      categories.length === 0
    )
      return;
    if (data && allDramas.length === 0) {
      const currentIndex = categories.findIndex(
        (c) => c.type_id === selectedCategory,
      );
      const next = categories[currentIndex + 1];
      if (next) {
        setSelectedCategory(next.type_id);
      }
    }
  }, [isLoading, data, allDramas, selectedCategory, categories, isSearchMode]);

  const observer = useRef<IntersectionObserver | undefined>(undefined);
  const lastDramaElementRef = useCallback(
    (node: HTMLDivElement) => {
      if (useVirtualization) return;
      if (isLoading) return;
      if (observer.current) observer.current.disconnect();
      // 搜索时不自动翻页，避免为了凑结果连续请求上游
      if (isSearchMode) return;
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      });
      if (node) observer.current.observe(node);
    },
    [
      isLoading,
      hasNextPage,
      isFetchingNextPage,
      useVirtualization,
      fetchNextPage,
      isSearchMode,
    ],
  );

  // 获取分类列表
  useEffect(() => {
    cleanExpiredCache().catch(console.error);

    const fetchCategories = async () => {
      const cats = await getShortDramaCategories();
      setCategories(cats);
      if (cats.length > 0 && !selectedCategory) {
        setSelectedCategory(cats[0].type_id);
      }
    };
    fetchCategories();
  }, []);

  // 监听滚动位置，控制返回顶部按钮显示
  useEffect(() => {
    const getScrollTop = () => {
      return document.body.scrollTop || 0;
    };

    let isRunning = false;
    const checkScrollPosition = () => {
      if (!isRunning) return;

      const scrollTop = getScrollTop();
      const shouldShow = scrollTop > 300;
      setShowBackToTop(shouldShow);

      requestAnimationFrame(checkScrollPosition);
    };

    isRunning = true;
    checkScrollPosition();

    const handleScroll = () => {
      const scrollTop = getScrollTop();
      setShowBackToTop(scrollTop > 300);
    };

    document.body.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      isRunning = false;
      document.body.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // 处理搜索
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  // 返回顶部功能
  const scrollToTop = () => {
    try {
      document.body.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    } catch {
      document.body.scrollTop = 0;
    }
  };

  const toggleVirtualization = () => {
    const newValue = !useVirtualization;
    setUseVirtualization(newValue);
    if (typeof window !== 'undefined') {
      localStorage.setItem(
        'useShortDramaVirtualization',
        JSON.stringify(newValue),
      );
    }
  };

  // 跳转播放页（与原卡片相同的行为）
  const playDrama = (drama: ShortDramaItem) => {
    window.location.href = `/play?title=${encodeURIComponent(drama.name)}&shortdrama_id=${drama.id}`;
  };

  const skeleton = (key: number) => (
    <div className='pcard sk' key={key} aria-hidden='true'>
      <div className='pcard-img' />
      <div className='sk-line' />
      <div className='sk-line short' />
    </div>
  );

  return (
    <PageLayout activePath='/shortdrama'>
      {/* 页面标题 */}
      <div className='view-head'>
        <h2>私密短剧</h2>
        <span className='hint'>精彩短剧，一刷到底 · 按分类挑选，点开即播放</span>
      </div>

      {/* 搜索栏 */}
      <div style={{ padding: '12px 16px 4px' }}>
        <div className='tb-search' style={{ display: 'flex', minWidth: 0, marginLeft: 0 }}>
          <input
            type='text'
            placeholder='搜索短剧名称...'
            style={{
              flex: 1,
              minWidth: 0,
              background: 'none',
              border: 0,
              outline: 'none',
              color: 'var(--txt)',
            }}
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
          />
          {searchQuery ? (
            <button
              type='button'
              onClick={() => handleSearch('')}
              aria-label='清除搜索'
              style={{ color: 'var(--txt-3)' }}
            >
              ✕
            </button>
          ) : null}
        </div>
      </div>

      {/* 分类筛选 */}
      {categories.length > 0 && (
        <div className='chips-scroll no-sb'>
          {categories.map((category) => (
            <button
              key={category.type_id}
              type='button'
              onClick={() => setSelectedCategory(category.type_id)}
              className={`chip${selectedCategory === category.type_id ? ' active' : ''}`}
            >
              {category.type_name}
            </button>
          ))}
        </div>
      )}

      {/* 虚拟化开关 */}
      <div className='player-row' style={{ padding: '2px 16px 8px', alignItems: 'center' }}>
        <span className='player-label' style={{ flex: '0 0 auto', paddingTop: 0 }}>
          列表模式
        </span>
        <div className='chip-group'>
          <button
            type='button'
            className={`chip${useVirtualization ? ' active' : ''}`}
            aria-pressed={useVirtualization}
            onClick={toggleVirtualization}
          >
            {useVirtualization ? '虚拟滑动 · 开' : '虚拟滑动 · 关'}
          </button>
        </div>
      </div>

      {/* 短剧网格 */}
      {useVirtualization ? (
        <VirtualGrid
          items={filteredDramas}
          className={GRID_CLASS}
          rowGapClass='pb-4'
          estimateRowHeight={280}
          endReached={() => {
            // 搜索时不自动翻页，由用户点击"加载更多"
            if (!isSearchMode && hasNextPage && !isFetchingNextPage) {
              fetchNextPage();
            }
          }}
          endReachedThreshold={3}
          restoreKey={`shortdrama:cat:${selectedCategory ?? ''}${isSearchMode ? `:search:${trimmedQuery}` : ''}`}
          renderItem={(drama: ShortDramaItem, index: number) => (
            <div className='card-wrap'>
              <ShortDramaCard drama={drama} priority={index < 30} />
            </div>
          )}
        />
      ) : (
        <div className={GRID_CLASS}>
          {filteredDramas.map((drama: ShortDramaItem, index: number) => (
            <div
              className='card-wrap'
              key={`${drama.id}-${index}`}
              ref={
                index === filteredDramas.length - 1
                  ? lastDramaElementRef
                  : null
              }
            >
              <DramaPoster drama={drama} onClick={() => playDrama(drama)} />
            </div>
          ))}
        </div>
      )}

      {/* 加载状态 */}
      {(isLoading || isFetchingNextPage) && (
        <div className='rank-grid' style={{ marginTop: 8 }}>
          {Array.from({ length: 12 }).map((_, index) => skeleton(index))}
        </div>
      )}

      {/* 搜索范围提示：仅搜索已加载内容，可手动加载更多 */}
      {isSearchMode && !isLoading && hasNextPage && (
        <div className='results-foot'>
          <div className='results-status'>
            仅搜索当前分类已加载的 {allDramas.length}{' '}
            部短剧，找不到可以加载更多后再搜
          </div>
          <button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className='pg-btn'
            style={{ marginTop: 10 }}
          >
            {isFetchingNextPage ? '加载中...' : '加载更多'}
          </button>
        </div>
      )}

      {/* 无更多数据提示 */}
      {!isLoading && !hasNextPage && filteredDramas.length > 0 && (
        <div className='results-foot'>
          <div className='results-status'>
            已经到底了 ～ 共 {filteredDramas.length} 部短剧
          </div>
        </div>
      )}

      {/* 无搜索结果 */}
      {!isLoading && filteredDramas.length === 0 && isSearchMode && (
        <div className='results-empty'>
          <div>没有找到相关短剧</div>
          <div style={{ marginTop: 4 }}>
            {hasNextPage
              ? '当前分类已加载的内容里没有匹配项，可以加载更多、换个关键词或切换分类'
              : '换个关键词试试，或者切换其他分类'}
          </div>
          <button
            type='button'
            className='pg-btn'
            style={{ marginTop: 12 }}
            onClick={() => handleSearch('')}
          >
            清除搜索条件
          </button>
        </div>
      )}

      {/* 返回顶部悬浮按钮 */}
      <button
        onClick={scrollToTop}
        className={`pg-btn${showBackToTop ? ' is-cur' : ''}`}
        style={{
          position: 'fixed',
          right: 16,
          bottom: 'calc(var(--tab-h) + var(--safe-b) + 16px)',
          zIndex: 500,
          width: 40,
          height: 40,
          padding: 0,
          boxShadow: '0 6px 18px rgba(0,0,0,.45)',
          opacity: showBackToTop ? 1 : 0,
          transform: showBackToTop ? 'translateY(0)' : 'translateY(10px)',
          pointerEvents: showBackToTop ? 'auto' : 'none',
          transition: 'opacity .2s ease, transform .2s ease',
        }}
        aria-label='返回顶部'
        aria-hidden={!showBackToTop}
      >
        ↑
      </button>
    </PageLayout>
  );
}
