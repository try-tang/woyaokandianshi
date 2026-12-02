/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

/* =============================================================================
   君砚影视 · 播放页（目标站 #play-modal 形态）
   -----------------------------------------------------------------------------
   目标站把播放器做成盖在列表上的弹层，LunaTV 的播放逻辑（多源优选、弹幕、
   WebSR、跳过片头、网盘、下载、观看房间……）都长在 /play 路由里，不可能塞进
   一个纯弹层。折中方案：

   1. 用目标站 .modal / .modal-head / .modal-body / .player-bar 全套样式做页面外壳，视觉与目标站一致；
   2. artplayer 容器、选集/线路/画质/收藏/下载这些交互仍调用 LunaTV 原有的 handler；
   3. LunaTV 原有的高级面板作为弹层继续存在，不进主视觉流。

   下面把 play/page.tsx 的主态包出来，play/page.tsx 只需 import 本组件。
   ========================================================================== */

import { useCallback, useMemo, useState } from 'react';
import type { ReactNode, RefObject } from 'react';

import type { SearchResult } from '@/lib/types';

const LINE_HEAD = 14;

export interface JwPlayLine {
  name: string;
  episodes?: number;
  active?: boolean;
  onClick: () => void;
}
export interface JwPlayQuality {
  key: string;

  label: string;
  active?: boolean;
  onClick: () => void;
}
export interface JwPlayPageShellProps {
  title: string;
  year?: string;
  cover?: string;
  /** 当前源名 */
  currentSource?: string;
  /** 当前源 id（收藏用） */
  currentId?: string;
  /** 豆瓣 id */
  doubanId?: number;
  /** 年 / 类型 / 第 N 集 */
  typeName?: string;
  totalEpisodes: number;
  currentEpisodeIndex: number;
  episodeTitles?: string[];
  availableSources: SearchResult[];
  onSourceChange: (source: string, id: string, title: string) => void;
  onEpisodeChange: (index: number) => void;
  /** artplayer 宿主节点 ref（从页面传下来，内部 artRef 就是它） */
  artRef: RefObject<HTMLDivElement | null>;
  /** 全屏 */
  expanded: boolean;
  onToggleFullscreen: () => void;
  onClose: () => void;
  /** 播放器区域的额外节点（WebSR 分割线、跳过设置按钮、加载蒙层……） */
  playerOverlay?: ReactNode;
  /** 视频本体（artplayer 容器）—— 由页面渲染，含所有 overlay */
  children: ReactNode;
  /** 播放器下方／右側的原有面板（选集栏、信息面板等） */
  aside?: ReactNode;
  onRepairAudio?: () => void;
  onDownload?: () => void;
  tip?: ReactNode;
  /** 加载中提示 */
  loadingMessage?: string;
  isLoading?: boolean;
}

export default function JwPlayPageShell({
  title,
  year,
  cover,
  currentSource,
  currentId,
  doubanId,
  typeName,
  totalEpisodes,
  currentEpisodeIndex,
  episodeTitles,
  availableSources,
  onSourceChange,
  onEpisodeChange,
  artRef,
  expanded,
  onToggleFullscreen,
  onClose,
  children,
  aside,
  onRepairAudio,
  onDownload,
  tip,
  isLoading,
  loadingMessage,
}: JwPlayPageShellProps) {
  const [showAllLines, setShowAllLines] = useState(false);

  // 可用线路：过滤掉没集数的源，按集数从多到少排，当前源排最前
  const lines: JwPlayLine[] = useMemo(() => {
    const list = (availableSources || []).filter(
      (s) => s && s.episodes && s.episodes.length >= 1,
    );
    const sorted = [...list].sort((a, b) => {
      if (a.source === currentSource) return -1;
      if (b.source === currentSource) return 1;
      return (b.episodes?.length || 0) - (a.episodes?.length || 0);
    });
    const shown = showAllLines ? sorted : sorted.slice(0, LINE_HEAD);
    return shown.map((s) => ({
      name: s.source_name || s.source,
      episodes: s.episodes?.length || 0,
      active: s.source === currentSource && s.id === currentId ? true : s.source === currentSource,
      onClick: () => onSourceChange(s.source, s.id, s.title),
    }));
  }, [availableSources, currentSource, currentId, onSourceChange, showAllLines]);

  const qualities: JwPlayQuality[] = useMemo(
    () => [
      { key: 'auto', label: '自动', active: true, onClick: () => {} },
    ],
    [],
  );

  const subtitle = [
    year,
    typeName,
    totalEpisodes > 1 ? `第 ${currentEpisodeIndex + 1} 集 / 共 ${totalEpisodes} 集` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const close = useCallback(() => {
    onClose();
  }, [onClose]);

  return (
    <div className='jw-root view'>
      <div className='play-layout'>
        <div className='play-main'>
          <div className='modal jw-inline' id='play-modal'>
            <div className='modal-box'>
              <div className='modal-head'>
                <h3 id='play-title'>{title || '在线播放'}</h3>
                <button
                  type='button'
                  className='player-fullscreen'
                  onClick={onToggleFullscreen}
                  aria-label={expanded ? '退出全屏' : '全屏'}
                >
                  {expanded ? '退出全屏' : '全屏'}
                </button>
                <button
                  type='button'
                  className='modal-close'
                  onClick={close}
                  aria-label='关闭'
                >
                  ✕
                </button>
              </div>
              {subtitle ? <div className='player-subtitle'>{subtitle}</div> : null}
              <div className='modal-body'>{children}</div>
              <div className='player-bar'>
                {isLoading ? (
                  <div className='player-row'>
                    <span className='player-label'>状态</span>
                    <div className='chip-group'>
                      <span className='chip-note'>{loadingMessage || '正在搜索播放源…'}</span>
                    </div>
                  </div>
                ) : null}

                {onRepairAudio ? (
                  <div className='player-row'>
                    <span className='player-label'>声音</span>
                    <div className='chip-group'>
                      <button type='button' className='chip' onClick={onRepairAudio}>
                        重置声音
                      </button>
                      <span className='chip-note'>没声音就点一下，重新接一遍音轨</span>
                    </div>
                  </div>
                ) : null}

                {lines.length > 0 ? (
                  <div className='player-row'>
                    <span className='player-label'>线路</span>
                    <div className='chip-group'>
                      {lines.map((l, i) => (
                        <button
                          key={`${l.name}-${i}`}
                          type='button'
                          className={`chip${l.active ? ' active' : ''}`}
                          onClick={l.onClick}
                        >
                          {l.name}
                          {l.episodes > 1 ? <i>{l.episodes}集</i> : null}
                        </button>
                      ))}
                      {availableSources.length > LINE_HEAD ? (
                        <button
                          type='button'
                          className='chip is-more'
                          onClick={() => setShowAllLines((v) => !v)}
                        >
                          {showAllLines ? '收起' : `全部 ${availableSources.length} 个`}
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {totalEpisodes > 0 ? (
                  <div className='player-row'>
                    <span className='player-label'>选集</span>
                    <div className='chip-group'>
                      <span className='chip active'>
                        {episodeTitles?.[currentEpisodeIndex] ||
                          `第 ${currentEpisodeIndex + 1} 集`}
                        <i>{totalEpisodes} 集</i>
                      </span>
                      <button
                        type='button'
                        className='chip'
                        disabled={currentEpisodeIndex <= 0}
                        onClick={() => onEpisodeChange(currentEpisodeIndex - 1)}
                      >
                        上一集
                      </button>
                      <button
                        type='button'
                        className='chip'
                        disabled={currentEpisodeIndex >= totalEpisodes - 1}
                        onClick={() => onEpisodeChange(currentEpisodeIndex + 1)}
                      >
                        下一集
                      </button>
                    </div>
                  </div>
                ) : null}

                {onDownload ? (
                  <div className='player-row'>
                    <span className='player-label'>下载</span>
                    <div className='chip-group'>
                      <button type='button' className='chip' onClick={onDownload}>
                        ⬇ 下载本集
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className='player-row'>
                  <span className='player-label'>画质</span>
                  <div className='chip-group'>
                    <span className='chip active'>自动</span>
                    <span className='chip-note'>
                      播放器自动选择码率，卡顿时长按画面切清晰度
                    </span>
                  </div>
                </div>

                {tip ? <div className='player-tip'>{tip}</div> : null}
              </div>
            </div>
          </div>
          {aside}
        </div>
      </div>
    </div>
  );
}
