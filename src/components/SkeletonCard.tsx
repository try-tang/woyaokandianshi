/* =============================================================================
   海报骨架（目标站 .pcard.sk）
   -----------------------------------------------------------------------------
   结构：.pcard.sk > .pcard-img + .sk-line + .sk-line.short
   动画与尺寸全部走 target-ui.css，和真实海报同宽同高，加载完不跳动。
   ========================================================================== */
export default function SkeletonCard() {
  return (
    <div className='pcard sk' aria-hidden='true'>
      <div className='pcard-img'>
        <div className='pcard-letter'>·</div>
      </div>
      <div className='sk-line' />
      <div className='sk-line short' />
    </div>
  );
}
