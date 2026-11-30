'use client';

/**
 * 路由切换占位（对齐目标站的骨架语言）
 *
 * 目标站没有全屏影院动效：首屏未就绪时就是一排 .pcard.sk 骨架。这里沿用同一套
 * 骨架灰阶 + 金色/品牌色，避免深色主题里闪出紫粉渐变。
 */
export function CinematicLoadingFallback() {
  return (
    <div className='jw-root' style={{ paddingTop: 8 }}>
      <div
        style={{
          margin: '0 auto',
          maxWidth: 'var(--maxw)',
          padding: '0 16px',
        }}
      >
        <div
          style={{
            height: 'clamp(180px, 42vh, 300px)',
            borderRadius: 'var(--r-l)',
            background:
              'linear-gradient(100deg,#17171d 30%,#23232c 50%,#17171d 70%)',
            backgroundSize: '220% 100%',
            animation: 'skShine 1.25s linear infinite',
            marginBottom: 20,
          }}
        />
        <div className='row-track no-sb'>
          {Array.from({ length: 6 }).map((_, i) => (
            <div className='pcard sk' key={i} aria-hidden='true'>
              <div className='pcard-img' />
              <div className='sk-line' />
              <div className='sk-line short' />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CinematicLoadingFallback;
