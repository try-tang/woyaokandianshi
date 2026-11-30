'use client';

import { useRouter } from 'next/navigation';

interface PlayErrorDisplayProps {
  error: string;
  videoTitle?: string;
}

/**
 * 播放失败态（目标站 showPlayError 的等价实现）
 *
 * 目标站播放器出错时只在播放器里留一行提示，不接管整页。这里保持同样的克制：
 * 一张 surface 卡片 + 错误原文 + 两个动作（重试 / 换个片）。
 */
export default function PlayErrorDisplay({
  error,
  videoTitle,
}: PlayErrorDisplayProps) {
  const router = useRouter();

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        padding: '24px 16px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          background: 'var(--surface)',
          border: '1px solid var(--line)',
          borderRadius: 'var(--r-l)',
          padding: '20px 18px',
        }}
      >
        <div
          style={{
            fontSize: 15,
            fontWeight: 700,
            color: 'var(--txt)',
            marginBottom: 10,
          }}
        >
          播放失败
        </div>

        <div
          style={{
            fontSize: 13,
            lineHeight: 1.7,
            color: 'var(--txt-2)',
            background: 'rgba(255,90,95,.1)',
            border: '1px solid rgba(255,90,95,.3)',
            borderRadius: 'var(--r-m)',
            padding: '10px 12px',
            marginBottom: 12,
            wordBreak: 'break-word',
          }}
        >
          {error}
        </div>

        <div
          style={{
            fontSize: 11.5,
            color: 'var(--txt-3)',
            marginBottom: 16,
          }}
        >
          换个线路或稍后重试都可以
          {videoTitle ? ` · 正在找「${videoTitle}」` : ''}
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type='button'
            className='btn-primary'
            style={{ flex: 1 }}
            onClick={() => window.location.reload()}
          >
            重新尝试
          </button>
          <button
            type='button'
            className='btn-ghost'
            style={{ flex: 1 }}
            onClick={() =>
              videoTitle
                ? router.push(`/search?q=${encodeURIComponent(videoTitle)}`)
                : router.back()
            }
          >
            {videoTitle ? '换个片源' : '返回上页'}
          </button>
        </div>
      </div>
    </div>
  );
}
