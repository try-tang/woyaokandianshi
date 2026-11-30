'use client';

/* =============================================================================
   君砚影视 · 豆瓣分类（?type=movie|tv&tag=xxx）
   -----------------------------------------------------------------------------
   目标站没有独立分类页，但导航里「电影 / 剧集 / 动漫 / 综艺」总要有落点。
   这里沿用目标站榜单页的视觉语言，不发明新样式：
     .view-head（标题 + 数据来源）→ .chips-scroll（标签）→ .rank-grid（海报网格）
     → .pager（分页）
   ========================================================================== */

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { inWatchlist, toggleWatchlist } from '@/lib/jw-storage';

import JwPoster, { JwPosterItem } from '../JwPoster';

interface DoubanSubject {
  id: string;
  title: string;
  poster: string;
  rate: string;
  year: string;
}

interface DoubanViewProps {
  type: 'movie' | 'tv';
  initialTag?: string;
}

const MOVIE_TAGS = [
  '热门',
  '最新',
  '豆瓣高分',
  'top250',
  '经典',
  '喜剧',
  '动作',
  '爱情',
  '科幻',
  '悬疑',
  '恐怖',
  '犯罪',
  '纪录片',
];

const TV_TAGS = [
  '热门',
  '最新',
  '豆瓣高分',
  '华语',
  '欧美',
  '日韩',
  '日本',
  '香港',
  '喜剧',
  '悬疑',
  '犯罪',
];

const PAGE_SIZE = 24;

export default function DoubanView({ type, initialTag = '热门' }: DoubanViewProps) {
  const router = useRouter();
  const [tag, setTag] = useState(initialTag || '热门');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<DoubanSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [favTick, setFavTick] = useState(0);

  const tags = type === 'tv' ? TV_TAGS : MOVIE_TAGS;

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const url = `/api/douban?type=${type}&tag=${encodeURIComponent(
      tag,
    )}&pageSize=${PAGE_SIZE}&pageStart=${(page - 1) * PAGE_SIZE}`;
    fetch(url, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data) => {
        if (!alive) return;
        setItems(Array.isArray(data?.list) ? data.list : []);
      })
      .catch(() => {
        if (alive) setItems([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [type, tag, page]);

  // 参数同步到地址栏，方便分享与刷新
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('type', type);
    params.set('tag', tag);
    if (page > 1) params.set('page', String(page));
    else params.delete('page');
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }, [type, tag, page]);

  const openItem = useCallback(
    (item: JwPosterItem) => router.push(item.href),
    [router],
  );

  const goPage = (next: number) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setPage(next);
  };

  return (
    <section className='view-douban'>
      <div className='view-head'>
        <h2>{type === 'tv' ? '剧集' : '电影'}</h2>
        <span className='hint'>数据来自豆瓣公开接口 · 点开即多源搜索</span>
      </div>

      <div className='chips-scroll no-sb' style={{ marginTop: 10 }}>
        {tags.map((t) => (
          <button
            key={t}
            type='button'
            className={`chip${t === tag ? ' active' : ''}`}
            onClick={() => {
              setTag(t);
              setPage(1);
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {loading && !items.length ? (
        <div className='rank-grid'>
          {Array.from({ length: 12 }).map((_, i) => (
            <div className='pcard sk' key={i} aria-hidden='true'>
              <div className='pcard-img' />
              <div className='sk-line' />
              <div className='sk-line short' />
            </div>
          ))}
        </div>
      ) : null}

      {!loading && !items.length ? (
        <div className='results-empty'>这个标签暂时取不到数据，换一个试试</div>
      ) : null}

      <div className='rank-grid'>
        {items.map((s, i) => {
          const faved = inWatchlist({ id: s.id, title: s.title });
          return (
            <div className='card-wrap' key={`${s.id}-${i}`}>
              <JwPoster
                item={{
                  key: `douban:${s.id}`,
                  title: s.title,
                  year: s.year,
                  poster: s.poster,
                  rate: s.rate,
                  href: `/play?title=${encodeURIComponent(s.title)}${
                    s.year ? `&year=${encodeURIComponent(s.year)}` : ''
                  }&douban_id=${s.id}&stype=${type}`,
                }}
                onClick={openItem}
              />
              <button
                type='button'
                className={`fav-btn${faved ? ' on' : ''}`}
                title={faved ? '已加入待看' : '加入待看'}
                onClick={() => {
                  toggleWatchlist({
                    id: s.id,
                    title: s.title,
                    year: s.year,
                    poster: s.poster,
                    cat: type,
                    rating: Number(s.rate) || 0,
                  });
                  setFavTick((n) => n + 1);
                }}
              >
                {faved ? '★' : '☆'}
              </button>
            </div>
          );
        })}
      </div>

      {items.length > 0 ? (
        <div className='results-foot'>
          <div className='pager'>
            <button
              type='button'
              className='pg-btn'
              disabled={page <= 1}
              onClick={() => goPage(Math.max(1, page - 1))}
            >
              ‹ 上一页
            </button>
            <button type='button' className='pg-btn is-cur'>
              {page}
            </button>
            <button
              type='button'
              className='pg-btn'
              disabled={items.length < PAGE_SIZE}
              onClick={() => goPage(page + 1)}
            >
              下一页 ›
            </button>
          </div>
        </div>
      ) : null}

      <span hidden>{favTick}</span>
    </section>
  );
}
