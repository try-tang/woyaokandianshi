'use client';

/* =============================================================================
   君砚影视 · 搜索（目标站 #view-search）
   -----------------------------------------------------------------------------
   目标站的搜索页分两态：
     1. 没搜过 → 搜索引导（大图标 + 「想看什么，直接搜」+ 四个示例词）
     2. 搜过 → 结果列表（海报 74px 宽 + 标题 + 元信息 + 右侧 ☆ 收藏）
   结果行用 74px 竖版小海报铺成一行一条，桌面两列，一屏能看到 8–10 条 ——
   比海报墙更适合「一串同名不同源的搜索结果」。
   ========================================================================== */

import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';

import { hashHue, letterOf, posterSrc } from '@/lib/jw-format';
import { inWatchlist, toggleWatchlist } from '@/lib/jw-storage';

interface SearchHit {
  id: string;
  source: string;
  title: string;
  year?: string;
  poster?: string;
  rate?: number | string;
  remark?: string;
  episodes?: number;
  type_name?: string;
}

const EXAMPLES = ['庆余年', '肖申克的救赎', '繁花', '三块广告牌'];

const SEARCH_ICON = (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth='2'
    strokeLinecap='round'
    aria-hidden='true'
  >
    <circle cx='11' cy='11' r='7' />
    <path d='M20 20l-3.6-3.6' />
  </svg>
);

function normalise(raw: unknown): SearchHit[] {
  // LunaTV /api/search 返回 { results: [...] }；字段名沿用 downstream 的原始名
  const list = (raw as { results?: unknown })?.results;
  if (!Array.isArray(list)) return [];
  return list.map((r) => {
    const it = r as Record<string, unknown>;
    const episodes = Number(
      (it.episodes as unknown[])?.length ?? it.total_episodes ?? 0,
    );
    return {
      id: String(it.id ?? ''),
      source: String(it.source ?? ''),
      title: String(it.title ?? ''),
      year: String(it.year ?? ''),
      poster: String(it.poster ?? ''),
      rate: (it.rate as number | string) ?? '',
      remark: String(it.remark ?? it.desc ?? ''),
      episodes: isFinite(episodes) ? episodes : 0,
      type_name: String(it.type_name ?? ''),
    };
  });
}

export default function SearchView({ initialQuery = '' }: { initialQuery?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);
  const [busy, setBusy] = useState(false);
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searched, setSearched] = useState('');
  const [favTick, setFavTick] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const tokenRef = useRef(0);

  const runSearch = useCallback(async (keyword: string) => {
    const word = keyword.trim();
    if (!word) return;
    const token = ++tokenRef.current;
    setBusy(true);
    setSearched(word);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(word)}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (token !== tokenRef.current) return; // 旧请求回包丢弃
      setHits(normalise(data));
    } catch {
      if (token === tokenRef.current) setHits([]);
    } finally {
      if (token === tokenRef.current) setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (initialQuery.trim()) runSearch(initialQuery);
    // 只在首次挂载时跑一次，之后由用户操作触发
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSearch(q);
    const params = new URLSearchParams(window.location.search);
    if (q.trim()) params.set('q', q.trim());
    else params.delete('q');
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  };

  const goPlay = (hit: SearchHit) => {
    const params = new URLSearchParams();
    params.set('source', hit.source);
    params.set('id', hit.id);
    params.set('title', hit.title);
    if (hit.year) params.set('year', hit.year);
    router.push(`/play?${params.toString()}`);
  };

  const close = () => {
    setHits([]);
    setSearched('');
    setQ('');
    const params = new URLSearchParams(window.location.search);
    params.delete('q');
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
    inputRef.current?.focus();
  };

  const hasResult = searched.length > 0;

  return (
    <section className='view-search'>
      <div className='sr-top'>
        <form className='sr-form' onSubmit={onSubmit} autoComplete='off'>
          {SEARCH_ICON}
          <input
            ref={inputRef}
            type='text'
            value={q}
            maxLength={40}
            placeholder='搜电影 / 电视剧 / 综艺 / 短剧 / 动漫'
            onChange={(e) => setQ(e.target.value)}
          />
          <button className='sr-go' type='submit' disabled={busy}>
            {busy ? '搜索中' : '搜索'}
          </button>
        </form>
      </div>

      {!hasResult && (
        <div className='search-intro'>
          <div className='si-ico'>🎬</div>
          <p className='si-title'>想看什么，直接搜</p>
          <p className='si-sub'>
            十多个片源同时帮你找
            <br />
            搜不到就回首页往下翻榜单，或者把片名告诉站长
          </p>
          <div className='si-examples'>
            {EXAMPLES.map((word) => (
              <button
                key={word}
                className='si-ex'
                type='button'
                onClick={() => {
                  setQ(word);
                  runSearch(word);
                }}
              >
                {word}
              </button>
            ))}
          </div>
          <p className='si-tip'>支持片名容错：记不全也能搜到</p>
        </div>
      )}

      {hasResult && (
        <div className='search-results'>
          <div className='results-head'>
            <h2>
              「{searched}」 的结果
              {hits.length ? <span> · 共 {hits.length} 条</span> : null}
            </h2>
            <button
              className='results-close'
              type='button'
              title='收起结果'
              onClick={close}
            >
              ✕
            </button>
          </div>

          {busy && !hits.length ? (
            <div className='results-loading'>正在同时搜索所有片源…</div>
          ) : null}

          {!busy && !hits.length ? (
            <div className='results-empty'>
              没搜到「{searched}」。
              <button
                className='empty-ask'
                type='button'
                onClick={() => router.push('/mine')}
              >
                去我的页提个求片
              </button>
            </div>
          ) : null}

          <div className='results-grid'>
            {hits.map((hit, i) => {
              const faved = inWatchlist({ id: hit.id, title: hit.title });
              const hue = hashHue(hit.title);
              const sub = [
                hit.year,
                hit.rate ? `★ ${hit.rate}` : '',
                hit.episodes > 1 ? `${hit.episodes} 集` : '',
                hit.source,
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <div className='card-wrap' key={`${hit.source}-${hit.id}-${i}`}>
                  <button
                    type='button'
                    className='r-card'
                    title={hit.title}
                    onClick={() => goPlay(hit)}
                  >
                    <div className='r-poster' style={{ ['--h' as string]: hue }}>
                      <div className='r-letter'>{letterOf(hit.title)}</div>
                      {hit.poster ? (
                        <img
                          src={posterSrc(hit.poster, 160)}
                          alt={hit.title}
                          loading='lazy'
                          decoding='async'
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : null}
                      {hit.remark ? <span className='r-badge'>{hit.remark}</span> : null}
                    </div>
                    <div className='r-body'>
                      <div className='r-title'>{hit.title}</div>
                      <div className='r-sub'>{sub}</div>
                    </div>
                  </button>
                  <button
                    type='button'
                    className={`fav-btn${faved ? ' on' : ''}`}
                    title={faved ? '已加入待看' : '加入待看'}
                    onClick={() => {
                      toggleWatchlist({
                        id: hit.id,
                        title: hit.title,
                        year: hit.year,
                        poster: hit.poster,
                        cat: hit.type_name,
                        rating: Number(hit.rate) || 0,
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

          {hits.length ? (
            <div className='results-foot'>
              <span className='results-status'>
                搜遍所有已启用的片源，点开即播 · 收藏后到「我的 → 待看」里找
              </span>
            </div>
          ) : null}
          {/* favTick 只用于触发重渲染，读取它避免 lint 报未使用 */}
          <span hidden>{favTick}</span>
        </div>
      )}
    </section>
  );
}
