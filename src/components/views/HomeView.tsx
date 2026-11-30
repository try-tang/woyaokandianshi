'use client';

/* =============================================================================
   君砚影视 · 首页（目标站 #view-home）
   -----------------------------------------------------------------------------
   目标站首页只有三块，简单到极致：
     1. 大 banner 轮播（今日电影 / 今日剧集）
     2. 三条横滑海报墙（豆瓣热门电影 / 热门剧集 / 豆瓣高分），每条 12 张，
        「更多 ›」带着榜单 key 跳到榜单页
   这里保持同样的信息密度与顺序，数据换成 LunaTV 的 /api/douban
   （tag 直接喂豆瓣 search_subjects 的 tag）。
   ========================================================================== */

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { inWatchlist, toggleWatchlist } from '@/lib/jw-storage';

import JwHero, { JwHeroItem } from '../JwHero';
import JwPoster, { JwPosterItem } from '../JwPoster';
import JwRow from '../JwRow';

interface DoubanSubject {
  id: string;
  title: string;
  poster: string;
  rate: string;
  year: string;
}

interface HomeRowDef {
  /** 榜单 key，与目标站同名，用于「更多 ›」联动榜单页 */
  key: string;
  title: string;
  type: 'movie' | 'tv';
  tag: string;
}

/** 三条片单的 tag 直接对应豆瓣 search_subjects 的 tag（与目标站同名同义） */
const HOME_ROWS: HomeRowDef[] = [
  { key: 'movie_hot_gaia', title: '豆瓣热门电影', type: 'movie', tag: '热门' },
  { key: 'tv_hot', title: '热门剧集', type: 'tv', tag: '热门' },
  { key: 'movie_high_score', title: '豆瓣高分', type: 'movie', tag: '豆瓣高分' },
];

const ROW_LIMIT = 12;

function playHref(title: string, year: string | undefined, doubanId: string, type: string) {
  const params = new URLSearchParams({ title });
  if (year) params.set('year', year);
  if (doubanId) params.set('douban_id', doubanId);
  if (type) params.set('stype', type);
  return `/play?${params.toString()}`;
}

function toItem(s: DoubanSubject, type: 'movie' | 'tv'): JwPosterItem {
  return {
    key: `douban:${s.id}`,
    title: s.title,
    year: s.year || '',
    poster: s.poster,
    rate: s.rate,
    href: playHref(s.title, s.year, s.id, type),
  };
}

export default function HomeView() {
  const router = useRouter();
  const [rows, setRows] = useState<Record<string, DoubanSubject[]>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({
    movie_hot_gaia: true,
    tv_hot: true,
    movie_high_score: true,
  });
  const [favTick, setFavTick] = useState(0);

  // 每行各自请求，谁先回来谁先渲染，不互相等
  useEffect(() => {
    let alive = true;
    HOME_ROWS.forEach(async (row) => {
      try {
        const url = `/api/douban?type=${row.type}&tag=${encodeURIComponent(
          row.tag,
        )}&pageSize=20&pageStart=0`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const list: DoubanSubject[] = Array.isArray(data?.list) ? data.list : [];
        if (!alive) return;
        setRows((prev) => ({ ...prev, [row.key]: list.slice(0, ROW_LIMIT) }));
      } catch {
        if (!alive) return;
        setRows((prev) => ({ ...prev, [row.key]: [] }));
      } finally {
        if (alive) setLoading((prev) => ({ ...prev, [row.key]: false }));
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const openItem = useCallback(
    (item: JwPosterItem) => {
      router.push(item.href);
    },
    [router],
  );

  // 今日推荐 = 两条片单的第一条（目标站也是两个 hero-slide）
  const heroItems = useMemo<JwHeroItem[]>(() => {
    const pick = (
      s: DoubanSubject | undefined,
      kind: 'movie' | 'tv',
    ): JwHeroItem | null => {
      if (!s) return null;
      return {
        key: `${kind}:${s.id}`,
        title: s.title,
        kind,
        year: s.year,
        poster: s.poster,
        rate: s.rate,
        onPlay: () => router.push(playHref(s.title, s.year, s.id, kind)),
        faved: inWatchlist({ id: `douban:${s.id}`, title: s.title }),
        onToggleFav: () => {
          toggleWatchlist({
            id: `douban:${s.id}`,
            title: s.title,
            year: s.year,
            poster: s.poster,
            cat: kind,
            rating: Number(s.rate) || 0,
          });
          setFavTick((n) => n + 1);
        },
      };
    };
    const items = [
      pick(rows.movie_hot_gaia?.[0], 'movie'),
      pick(rows.tv_hot?.[0], 'tv'),
    ].filter(Boolean) as JwHeroItem[];
    return items;
    // favTick 变了要重算「是否已收藏」
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows.movie_hot_gaia, rows.tv_hot, router, favTick]);

  // 「↻ 换一部」：从当前三行里随机抽一张跳过去（顶栏按钮广播事件）
  const poolRef = useRef<string[]>([]);
  poolRef.current = HOME_ROWS.flatMap((row) =>
    (rows[row.key] || []).map((s) => playHref(s.title, s.year, s.id, row.type)),
  );

  useEffect(() => {
    const handler = () => {
      const pool = poolRef.current;
      if (!pool.length) return;
      router.push(pool[Math.floor(Math.random() * pool.length)]);
    };
    window.addEventListener('jw:shuffle', handler);
    return () => window.removeEventListener('jw:shuffle', handler);
  }, [router]);

  return (
    <div id='view-home'>
      {heroItems.length > 0 && <JwHero items={heroItems} interval={8000} />}

      {HOME_ROWS.map((row, i) => {
        const list = rows[row.key] || [];
        return (
          <JwRow
            key={row.key}
            title={row.title}
            moreHref={`/rank?list=${encodeURIComponent(row.key)}`}
            loading={loading[row.key]}
            empty='这块内容暂时取不到，稍后再试'
            skeletonCount={i === 0 ? 8 : 6}
          >
            {list.length
              ? list.map((s, idx) => (
                  <JwPoster
                    key={s.id}
                    item={toItem(s, row.type)}
                    onClick={openItem}
                    priority={i === 0 && idx < 4}
                  />
                ))
              : null}
          </JwRow>
        );
      })}

      {/* 底部留白：给固定标签栏一点呼吸，避免最后一行贴着底栏 */}
      <div aria-hidden='true' style={{ height: 8 }} />
    </div>
  );
}
