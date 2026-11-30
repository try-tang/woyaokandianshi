'use client';

/* =============================================================================
   换源 / 初始化蒙层（目标站风格：纯黑底 + 一行状态字，不再闪绿色影院动效）
   ========================================================================== */

interface VideoLoadingOverlayProps {
  isVisible: boolean;
  loadingStage: 'sourceChanging' | 'initing';
}

export default function VideoLoadingOverlay({
  isVisible,
  loadingStage,
}: VideoLoadingOverlayProps) {
  if (!isVisible) return null;

  return (
    <div
      className='absolute inset-0 flex items-center justify-center'
      style={{
        zIndex: 40,
        background: 'rgba(0,0,0,.72)',
        backdropFilter: 'blur(2px)',
        WebkitBackdropFilter: 'blur(2px)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 16px',
          borderRadius: 999,
          background: 'rgba(22,22,28,.92)',
          border: '1px solid rgba(255,255,255,.14)',
        }}
      >
        <span
          aria-hidden='true'
          style={{
            width: 14,
            height: 14,
            borderRadius: '50%',
            border: '2px solid rgba(255,255,255,.22)',
            borderTopColor: 'var(--brand, #00a6ff)',
            animation: 'jwSpin .8s linear infinite',
            display: 'inline-block',
          }}
        />
        <span style={{ fontSize: 13, color: 'var(--txt-2, rgba(255,255,255,.66))' }}>
          {loadingStage === 'sourceChanging' ? '正在切换线路…' : '正在加载视频…'}
        </span>
      </div>
    </div>
  );
}
