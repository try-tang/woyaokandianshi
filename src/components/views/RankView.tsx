'use client';

/* =============================================================================
   君砚影视 · 榜单（目标站 #view-rank）
   -----------------------------------------------------------------------------
   目标站的榜单是两级筛选：
     一级 .seg —— 大分组（电影 / 电影题材 / 剧集 / 综艺·纪录），下划线选中态
     二级 .chips-scroll —— 该分组下的具体榜单，圆角胶囊
   下面 .rank-grid 是 3 列（桌面 6–7 列）的竖版海报网格，左上角排名角标
   （前三名是红橙渐变），右下角金色评分。
   ========================================================================== */

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { hashHue, letterOf, posterSrc } from '@/lib/jw-format';
import { inWatchlist, toggleWatchlist } from '@/lib/jw-storage';

interface DoubanSubject {
  id: string;
  title: string;
  poster: string;
  rate: string;
  year: string;
}

interface RankList {
  key: string;
  label: string;
  type: 'movie' | 'tv';
  tag: string;
}

interface RankGroup {
  name: string;
  lists: RankList[];
}

/** 与目标站 /api/config 的 doubanGroups 同构（key 也保持一致，便于首页「更多」直达） */
const GROUPS: RankGroup[] = [
  {
    name: '电影',
    lists: [
      { key: 'movie_hot_gaia', label: '热门电影', type: 'movie', tag: '热门' },
      { key: 'movie_high_score', label: '豆瓣高分', type: 'movie', tag: '豆瓣高分' },
      { key: 'movie_top250', label: 'Top 250', type: 'movie', tag: 'top250' },
      { key: 'movie_latest', label: '最新上映', type: 'movie', tag: '最新' },
      { key: 'movie_classic', label: '经典老片', type: 'movie', tag: '经典' },
    ],
  },
  {
    name: '剧集',
    lists: [
      { key: 'tv_hot', label: '热门剧集', type: 'tv', tag: '热门' },
      { key: 'tv_domestic', label: '华语剧', type: 'tv', tag: '华语' },
      { key: 'tv_american', label: '欧美剧', type: 'tv', tag: '欧美' },
      { key: 'tv_korean', label: '日韩剧', type: 'tv', tag: '日韩' },
      { key: 'tv_japanese', label: '日剧', type: 'tv', tag: '日本' },
      { key: 'tv_hongkong', label: '港剧', type: 'tv', tag: '香港' },
    ],
  },
  {
    name: '题材',
    lists: [
      { key: 'movie_comedy', label: '喜剧', type: 'movie', tag: '喜剧' },
      { key: 'movie_action', label: '动作', type: 'movie', tag: '动作' },
      { key: 'movie_romance', label: '爱情', type: 'movie', tag: '爱情' },
      { key: 'movie_scifi', label: '科幻', type: 'movie', tag: '科幻' },
      { key: 'movie_suspense', label: '悬疑', type: 'movie', tag: '悬疑' },
      { key: 'movie_horror', label: '恐怖', type: 'movie', tag: '恐怖' },
      { key: 'movie_crime', label: '犯罪', type: 'movie', tag: '犯罪' },
      { key: 'movie_documentary', label: '纪录片', type: 'movie', tag: '纪录片' },
    ],
  },
];

const PAGE_SIZE = 24;

function findList(key: string): { group: number; list: RankList } | null {
  for (let gi = 0; gi < GROUPS.length; gi++) {
    const hit = GROUPS[gi].lists.find((l) => l.key === key);
    if (hit) return { group: gi, list: hit };
  }
  return null;
}

export default function RankView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialKey = searchParams?.get('list') || GROUPS[0].lists[0].key;
  const found = findList(initialKey) || { group: 0, list: GROUPS[0].lists[0] };

  const [groupIdx, setGroupIdx] = useState(found.group);
  const [listKey, setListKey] = useState(found.list.key);
  const [items, setItems] = useState<DoubanSubject[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [favTick, setFavTick] = useState(0);
  const tokenRef = useRef(0);

  const current = useMemo(() => findList(listKey)?.list || GROUPS[0].lists[0], [listKey]);
  const currentGroup = GROUPS[groupIdx] || GROUPS[0];

  const load = useCallback(
    async (list: RankList, pageNo: number) => {
      const token = ++tokenRef.current;
      setLoading(true);
      try {
        const url = `/api/douban?type=${list.type}&tag=${encodeURIComponent(
          list.tag,
        )}&pageSize=${PAGE_SIZE}&pageStart=${(pageNo - 1) * PAGE_SIZE}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const raw: DoubanSubject[] = Array.isArray(data?.list) ? data.list : [];
        if (token !== tokenRef.current) return;
        setItems(raw);
      } catch {
        if (token === tokenRef.current) setItems([]);
      } finally {
        if (token === tokenRef.current) setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    load(current, page);
  }, [current, page, load]);

  // 榜单 key 同步进地址栏，方便直接分享
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('list', listKey);
    if (page > 1) params.set('page', String(page));
    else params.delete('page');
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }, [listKey, page]);

  const pickList = (list: RankList) => {
    setListKey(list.key);
    setPage(1);
  };

  const goPlay = (s: DoubanSubject) => {
    const params = new URLSearchParams({ title: s.title });
    if (s.year) params.set('year', s.year);
    if (s.id) params.set('douban_id', s.id);
    params.set('stype', current.type);
    router.push(`/play?${params.toString()}`);
  };

  const totalLists = GROUPS.reduce((n, g) => n + g.lists.length, 0);

  return (
    <section className='view-rank'>
      <div className='view-head'>
        <h2>豆瓣榜单</h2>
        <span className='hint'>共 {totalLists} 个榜单 · 数据来自豆瓣公开接口</span>
      </div>

      <div className='rank-groups'>
        <div className='seg no-sb'>
          {GROUPS.map((g, i) => (
            <button
              key={g.name}
              type='button'
              className={`seg-item${i === groupIdx ? ' active' : ''}`}
              onClick={() => {
                setGroupIdx(i);
                const first = GROUPS[i].lists[0];
                if (first) pickList(first);
              }}
            >
              {g.name}
            </button>
          ))}
        </div>

        <div className='chips-scroll no-sb'>
          {currentGroup.lists.map((l) => (
            <button
              key={l.key}
              type='button'
              className={`chip rank-chip${l.key === listKey ? ' active' : ''}`}
              onClick={() => pickList(l)}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !items.length ? (
        <div className='rank-grid'>
          {Array.from({ length: 12 }).map((_, i) => (
            <div className='rk-card' key={i} aria-hidden='true'>
              <div
                className='rk-poster'
                style={{
                  background:
                    'linear-gradient(100deg,#17171d 30%,#23232c 50%,#17171d 70%)',
                  backgroundSize: '220% 100%',
                  animation: 'skShine 1.25s linear infinite',
                }}
              />
              <div className='sk-line' />
              <div className='sk-line short' />
            </div>
          ))}
        </div>
      ) : null}

      {!loading && !items.length ? (
        <div className='results-empty'>
          这个榜单暂时取不到数据，换一个试试
        </div>
      ) : null}

      <div className='rank-grid'>
        {items.map((s, i) => {
          const rank = (page - 1) * PAGE_SIZE + i + 1;
          const faved = inWatchlist({ id: s.id, title: s.title });
          const rate = Number(s.rate);
          return (
            <div className='card-wrap' key={`${s.id}-${i}`}>
              <button
                type='button'
                className='rk-card'
                title={s.year ? `${s.title}（${s.year}）` : s.title}
                onClick={() => goPlay(s)}
              >
                <div
                  className='rk-poster'
                  style={{ ['--h' as string]: hashHue(s.title) }}
                >
                  <div className='rk-letter'>{letterOf(s.title)}</div>
                  {s.poster ? (
                    <img
                      src={posterSrc(s.poster, 220)}
                      alt={s.title}
                      loading='lazy'
                      decoding='async'
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  ) : null}
                  <span className={`rk-rank${rank <= 3 ? ' is-top' : ''}`}>{rank}</span>
                  {rate > 0 ? (
                    <span className='rk-rate'>{rate.toFixed(1)}</span>
                  ) : (
                    <span className='rk-rate is-none'>暂无</span>
                  )}
                </div>
                <div className='rk-title'>{s.title}</div>
                <div className='rk-meta'>{s.year || ''}</div>
              </button>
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
                    cat: current.type,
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
              onClick={() => setPage((p) => Math.max(1, p - 1))}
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
              onClick={() => setPage((p) => p + 1)}
            >
              下一页 ›
            </button>
          </div>
          <span className='results-status'>点开海报即开始多源搜索，自动挑最快的线路</span>
        </div>
      ) : null}
      <span hidden>{favTick}</span>
    </section>
  );
}
