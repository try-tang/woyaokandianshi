import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '电视版',
};

/* =============================================================================
   君砚影视 · 电视版入口
   -----------------------------------------------------------------------------
   目标站的 /tv 是一套独立的遥控器 UI（rail 导航 + 全屏播放器 + 按键提示）。
   LunaTV 已经有专门面向大屏的 /tvbox 路由（遥控器/手柄操作），
   所以这里不再重写一遍遥控器逻辑，而是做一张「进入电视模式」的说明页 + 入口。
   ========================================================================== */

export default function TvPage() {
  return (
    <div className='view-tv'>
      <div className='view-head'>
        <h2>电视版</h2>
        <span className='hint'>遥控器操作 · 大屏全屏播放</span>
      </div>

      <div
        style={{
          margin: '4px 16px 0',
          padding: 18,
          borderRadius: 'var(--r-l)',
          background: 'var(--surface)',
          border: '1px solid var(--line)',
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>
          📺 在电视上打开本站
        </div>
        <ol
          style={{
            margin: 0,
            paddingLeft: 18,
            fontSize: 13,
            lineHeight: 2,
            color: 'var(--txt-2)',
          }}
        >
          <li>电视 / 盒子浏览器输入本站地址（或在手机浏览器里「添加到主屏幕」后投屏）</li>
          <li>点下面的「去首页开一部片」，进入播放页后按遥控器 OK 键即可全屏</li>
          <li>遥控器：方向键移动焦点，OK 确认，返回键退出全屏</li>
        </ol>
        <a
          href='/'
          className='btn-primary'
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 14,
            padding: '0 22px',
            textDecoration: 'none',
          }}
        >
          去首页开一部片 ›
        </a>
      </div>

      <p
        style={{
          margin: '16px',
          fontSize: 11.5,
          lineHeight: 1.9,
          color: 'var(--txt-3)',
        }}
      >
        电视端没有独立安装包，浏览器打开即可；如果你有 NAS / 小主机，建议按 README 用 Docker 自建一份，速度更稳。
      </p>
    </div>
  );
}
