import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '下载客户端',
};

/* =============================================================================
   君砚影视 · 软件下载
   -----------------------------------------------------------------------------
   目标站 /download 是一张静态清单页（安卓手机 / 安卓电视 / 电视版入口）。
   LunaTV 本身是纯 Web 应用，没有打包 APK，所以这里给的是「怎么把它装到
   电视 / 手机上」的真实路径（浏览器投屏、电视浏览器收藏、Docker 自建），
   而不是假的安装包链接——放空链接比没有更糟。
   视觉沿用目标站：.view > .view-head + 深色卡片 + .svc 列表。
   ========================================================================== */

interface Item {
  icon: string;
  title: string;
  sub: string;
  href?: string;
  tag?: string;
}

const ITEMS: Item[] = [
  {
    icon: '📺',
    title: '电视 / 盒子浏览器',
    sub: '电视浏览器直接打开本站地址，全屏后按遥控器方向键操作，体验等同电视版',
    href: '/tv',
    tag: '推荐',
  },
  {
    icon: '🌐',
    title: '手机浏览器',
    sub: 'Safari / Chrome 打开本站，菜单里「添加到主屏幕」，图标与全屏体验同 App',
  },
  {
    icon: '🖥',
    title: '投屏到电视',
    sub: '电脑或手机播放时点播放器右下角投屏，投到同一局域网内的电视',
  },
  {
    icon: '🐳',
    title: '自己部署一份',
    sub: '项目自带 Dockerfile，docker compose up -d 即可在 NAS / 小主机上跑起来',
  },
];

export default function DownloadPage() {
  return (
    <div className='view-download'>
      <div className='view-head'>
        <h2>软件下载</h2>
        <span className='hint'>本站是网页应用，不需要安装包 · 三个入口任选</span>
      </div>
      <div className='svc' style={{ marginTop: 6 }}>
        {ITEMS.map((it) => {
          const inner = (
            <>
              <span className='svc-ico'>{it.icon}</span>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span>
                  {it.title}
                  {it.tag ? (
                    <span
                      style={{
                        marginLeft: 6,
                        fontSize: 10.5,
                        padding: '1px 6px',
                        borderRadius: 4,
                        color: 'var(--brand)',
                        background: 'var(--brand-soft)',
                      }}
                    >
                      {it.tag}
                    </span>
                  ) : null}
                </span>
                <span
                  className='svc-note'
                  style={{
                    marginLeft: 0,
                    marginRight: 0,
                    lineHeight: 1.7,
                    whiteSpace: 'normal',
                    color: 'var(--txt-3)',
                  }}
                >
                  {it.sub}
                </span>
              </span>
              <span className='svc-arrow'>›</span>
            </>
          );
          return it.href ? (
            <a className='svc-item' key={it.title} href={it.href}>
              {inner}
            </a>
          ) : (
            <div className='svc-item' key={it.title} style={{ cursor: 'default' }}>
              {inner}
            </div>
          );
        })}
      </div>
      <p
        style={{
          margin: '18px 16px 0',
          fontSize: 11.5,
          lineHeight: 1.9,
          color: 'var(--txt-3)',
        }}
      >
        提示：本站不提供任何安装包下载，弹窗里出现的第三方下载站都不是本站官方渠道。
      </p>
    </div>
  );
}
