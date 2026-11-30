'use client';

/* =============================================================================
   君砚影视 · 页脚（目标站 footer.site-footer）
   ========================================================================== */

import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className='site-footer'>
      <p>
        影视数据来自豆瓣公开榜单（评分 6 分以上）· 播放源由站点配置决定，请使用合规资源
      </p>
      <p className='footer-links'>
        📺 <Link href='/tv'>电视版</Link> · <Link href='/download'>软件下载</Link>
      </p>
    </footer>
  );
}
