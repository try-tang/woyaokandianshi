'use client';

/* =============================================================================
   君砚影视 · 我的（目标站 #view-mine）
   -----------------------------------------------------------------------------
   目标站把「我的」做成三块：
     1. 头像 + 「我的观影」+ 「记录只存在这台设备，不上传服务器」
     2. 两个统计数字（观看记录 / 待看）+ 两个页签 + 清空
     3. 竖版海报网格（3 列 / 桌面 5 列），每张卡下面两个小按钮：续看 / 删除
     4. 服务区 .svc：求片 / 赞赏支持 / 赞赏留言板 / 站长通知 / 私密短剧 /
        软件下载 / 电视版 / 管理员后台

   数据源：优先本机 localStorage（jw_history_v1 / jw_watchlist_v1），
   后端 /api/favorites 可用时再合并，保证换了设备也看得到收藏。
   ========================================================================== */

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useSiteProbe } from '@/hooks/useSiteProbe';
import { hashHue, letterOf, posterSrc } from '@/lib/jw-format';
import {
  JwHistoryItem,
  JwWatchItem,
  clearHistory,
  clearWatchlist,
  getHistory,
  getWatchlist,
  removeHistory,
  removeWatch,
  timeAgo,
} from '@/lib/jw-storage';

import { ConfirmDialog } from '../ConfirmDialog';
import JwModals, { JwModalName } from '../JwModals';

type MineTab = 'history' | 'list';

interface SvcItem {
  id: string;
  icon: string;
  label: string;
  note?: string;
  /** 站内路由跳转 */
  href?: string;
  /** 或打开弹窗 */
  modal?: JwModalName;
}

function playHref(title: string, year?: string) {
  const params = new URLSearchParams({ title });
  if (year) params.set('year', year);
  return `/play?${params.toString()}`;
}

interface RemoteFavorite {
  key?: string;
  title?: string;
  year?: string;
  cover?: string;
  type?: string;
  save_time?: number;
}

export default function MineView() {
  const router = useRouter();
  const probe = useSiteProbe();
  const [tab, setTab] = useState<MineTab>('history');
  const [history, setHistory] = useState<JwHistoryItem[]>([]);
  const [watchlist, setWatchlist] = useState<JwWatchItem[]>([]);
  const [remoteCount, setRemoteCount] = useState(0);
  const [modal, setModal] = useState<JwModalName>(null);
  const [askClear, setAskClear] = useState(false);

  const reload = useCallback(() => {
    setHistory(getHistory());
    setWatchlist(getWatchlist());
  }, []);

  // 本机记录：进入即读
  useEffect(() => {
    reload();
  }, [reload]);

  // 后端收藏：能拿到就合并（未登录 / 离线直接跳过，本机记录照样能用）
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/favorites', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as Record<string, RemoteFavorite>;
        if (!alive || !data || typeof data !== 'object') return;
        const remote: JwWatchItem[] = Object.values(data).map((f) => ({
          id: String(f.key ?? f.title ?? ''),
          title: String(f.title ?? ''),
          year: String(f.year ?? ''),
          poster: String(f.cover ?? ''),
          cat: String(f.type ?? ''),
          ts: Number(f.save_time ?? Date.now()),
        }));
        if (!remote.length) return;
        setRemoteCount(remote.length);
        setWatchlist((local) => {
          const seen = new Set(local.map((x) => x.title));
          const merged = [...local];
          remote.forEach((r) => {
            if (r.title && !seen.has(r.title)) {
              seen.add(r.title);
              merged.push(r);
            }
          });
          return merged;
        });
      } catch {
        /* 未登录 / 离线：保持本机记录 */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // 通知弹窗里的「赞赏支持」按钮：切到赞赏弹窗
  useEffect(() => {
    const onOpenTip = () => setModal('tip');
    window.addEventListener('jw:open-tip', onOpenTip);
    return () => window.removeEventListener('jw:open-tip', onOpenTip);
  }, []);

  const list = tab === 'history' ? history : watchlist;

  const services: SvcItem[] = useMemo(
    () => [
      { id: 'req', icon: '📝', label: '求片', modal: 'request' },
      { id: 'tip', icon: '💰', label: '赞赏支持', note: '全部用于服务器', modal: 'tip' },
      { id: 'tipwall', icon: '💬', label: '赞赏留言板', modal: 'tipwall' },
      { id: 'notice', icon: '📢', label: '站长通知', modal: 'notice' },
      {
        id: 'shorts',
        icon: '🔒',
        label: '私密短剧',
        note: '密码进入 · 竖屏连看',
        href: '/shortdrama',
      },
      {
        id: 'download',
        icon: '⬇',
        label: '软件下载',
        note: '安卓手机和电视',
        href: '/download',
      },
      { id: 'tv', icon: '📺', label: '打开电视版', href: '/tv' },
      { id: 'admin', icon: '⚙', label: '管理员后台', href: '/admin' },
    ],
    [],
  );

  const emptyText =
    tab === 'history'
      ? '还没有观看记录。去首页点开一部片，会自动记在这里，下次能接着看。'
      : '待看清单是空的。在搜索结果或榜单里点一下 ☆ 就能收藏，回头在这儿找。';

  const onClear = () => {
    if (tab === 'history') clearHistory();
    else clearWatchlist();
    reload();
    setAskClear(false);
  };

  return (
    <section className='view-mine mine-view'>
      <div className='mine-top'>
        <div className='mine-avatar'>{(probe.siteName || '影').charAt(0)}</div>
        <div>
          <div className='mine-name'>{probe.username || '我的观影'}</div>
          <div className='mine-sub'>记录只存在这台设备，不上传服务器</div>
        </div>
      </div>

      <div className='mine-stats'>
        <div className='stat'>
          <div className='stat-n'>{history.length}</div>
          <div className='stat-l'>观看记录</div>
        </div>
        <div className='stat'>
          <div className='stat-n'>{watchlist.length}</div>
          <div className='stat-l'>
            待看
            {remoteCount > 0 ? <i style={{ opacity: 0.6 }}> · 云端 {remoteCount}</i> : null}
          </div>
        </div>
      </div>

      <div className='mine-tabs'>
        <button
          type='button'
          className={`mine-tab${tab === 'history' ? ' active' : ''}`}
          onClick={() => setTab('history')}
        >
          观看记录
        </button>
        <button
          type='button'
          className={`mine-tab${tab === 'list' ? ' active' : ''}`}
          onClick={() => setTab('list')}
        >
          待看
        </button>
        {list.length > 0 ? (
          <button className='mine-clear' type='button' onClick={() => setAskClear(true)}>
            清空
          </button>
        ) : null}
      </div>

      {list.length ? (
        <div className='mine-grid'>
          {list.map((it) => {
            const pos = 'pos' in it ? Number(it.pos) || 0 : 0;
            const dur = 'dur' in it ? Number(it.dur) || 0 : 0;
            const pct = dur > 0 ? Math.min(100, Math.round((pos / dur) * 100)) : 0;
            const epName = 'epName' in it ? String(it.epName || '') : '';
            const epIndex = 'ep' in it ? Number(it.ep) : undefined;
            const sub =
              tab === 'history'
                ? [
                    epName || (epIndex !== undefined && epIndex >= 0 ? `第 ${epIndex + 1} 集` : ''),
                    pct ? `已看 ${pct}%` : '',
                    timeAgo(it.ts),
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : [it.year, it.rating ? `★ ${it.rating}` : '', timeAgo(it.ts)]
                    .filter(Boolean)
                    .join(' · ');
            return (
              <div className='mine-card' key={`${it.id}-${it.title}`}>
                <div
                  className='mine-poster'
                  style={{ ['--h' as string]: hashHue(it.title) }}
                >
                  <div className='r-letter'>{letterOf(it.title)}</div>
                  {it.poster ? (
                    <img
                      src={posterSrc(it.poster, 220)}
                      alt=''
                      loading='lazy'
                      decoding='async'
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  ) : null}
                  {pct ? (
                    <div className='mine-prog'>
                      <i style={{ width: `${pct}%` }} />
                    </div>
                  ) : null}
                </div>
                <div className='mine-body'>
                  <div className='mine-title'>{it.title}</div>
                  <div className='mine-sub'>{sub}</div>
                </div>
                <div className='mine-ops'>
                  <button
                    type='button'
                    className='mini-btn play'
                    onClick={() => router.push(playHref(it.title, it.year))}
                  >
                    {tab === 'history' && pos > 5 ? '续看' : '播放'}
                  </button>
                  <button
                    type='button'
                    className='mini-btn'
                    onClick={() => {
                      const key = it.id || it.title;
                      if (tab === 'history') removeHistory(key);
                      else removeWatch(key);
                      reload();
                    }}
                  >
                    {tab === 'history' ? '删除' : '移除'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className='results-empty mine-empty'>{emptyText}</div>
      )}

      {/* 服务区 */}
      <div className='svc'>
        {services.map((s) => {
          const inner = (
            <>
              <span className='svc-ico'>{s.icon}</span>
              <span>{s.label}</span>
              {s.note ? <span className='svc-note'>{s.note}</span> : null}
              <span className='svc-arrow'>›</span>
            </>
          );
          if (s.href) {
            return (
              <a className='svc-item' key={s.id} href={s.href}>
                {inner}
              </a>
            );
          }
          return (
            <button
              type='button'
              className='svc-item'
              key={s.id}
              onClick={() => s.modal && setModal(s.modal)}
            >
              {inner}
            </button>
          );
        })}
      </div>

      <ConfirmDialog
        isOpen={askClear}
        title='确认清空'
        message={
          tab === 'history'
            ? `确定要清空全部 ${history.length} 条观看记录吗？此操作无法撤销。`
            : `确定要清空全部 ${watchlist.length} 部待看吗？此操作无法撤销。`
        }
        confirmText='清空'
        cancelText='取消'
        variant='danger'
        onConfirm={onClear}
        onCancel={() => setAskClear(false)}
      />

      <JwModals name={modal} onClose={() => setModal(null)} />
    </section>
  );
}
