/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { memo } from 'react';

interface LoadingScreenProps {
  loadingStage: 'searching' | 'preferring' | 'fetching' | 'ready';
  loadingMessage: string;
  speedTestProgress?: {
    current: number;
    total: number;
    currentSource: string;
    result?: string;
  } | null;
}

/**
 * 播放页加载态（目标站视觉）
 *
 * 目标站开播前没有花哨动画，就是一个骨架 + 一句小字。这里同样只保留：
 *   .player-loading  （.modal 形态的骨架）
 *     海报位 2:3 骨架 / 标题骨架 / 一行提示文字
 * 旧的绿色渐变影院图标、跳动粒子全部去掉，避免和纯黑设计语言打架。
 */
const LoadingScreen = memo(function LoadingScreen({
  loadingStage,
  loadingMessage,
  speedTestProgress,
}: LoadingScreenProps) {
  const icon =
    loadingStage === 'searching'
      ? '🔍'
      : loadingStage === 'preferring'
        ? '⚡'
        : loadingStage === 'fetching'
          ? '🎬'
          : '✨';

  return (
    <div className='jw-root view'>
      <div className='player-loading'>
        <div className='pl-card'>
          <div className='pl-poster'>
            <span>{icon}</span>
          </div>
          <div className='pl-body'>
            <div className='sk-line' style={{ height: 18, width: '62%' }} />
            <div className='sk-line' style={{ width: '38%' }} />
            <p className='pl-msg'>{loadingMessage || '正在准备播放…'}</p>
            {speedTestProgress ? (
              <p className='pl-sub'>
                {speedTestProgress.current}/{speedTestProgress.total}
                {speedTestProgress.currentSource
                  ? ` · ${speedTestProgress.currentSource}`
                  : ''}
                {speedTestProgress.result ? ` · ${speedTestProgress.result}` : ''}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
});

export default LoadingScreen;
