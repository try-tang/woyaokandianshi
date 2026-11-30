'use client';

/* =============================================================================
   页面容器（目标站 .view）
   -----------------------------------------------------------------------------
   目标站每个视图都套在 .view 里：
     padding-top: 54px + 状态栏（给悬浮顶栏让位）
     padding-bottom: 26px
     max-width: 1240px，居中
   组件级样式全在 src/styles/target-ui.css。

   历史包袱说明：LunaTV 原来这里有两套布局（ModernNav / 旧 Sidebar），
   现在导航统一由 NavigationShell（顶栏 + 底部标签栏）负责，所以这里只输出
   内容容器；activePath / useModernNav 两个参数保留签名，避免几十处调用点报错。
   ========================================================================== */

import { ReactNode } from 'react';

interface PageLayoutProps {
  children: ReactNode;
  /** 保留兼容：现在不再切换布局 */
  activePath?: string;
  /** 保留兼容：现在统一使用目标站外壳 */
  useModernNav?: boolean;
  /** 是否套 .view 内边距（播放页 / 直播页这类全屏页面关掉） */
  padded?: boolean;
  /** 额外类名 */
  className?: string;
}

const PageLayout = ({
  children,
  padded = true,
  className = '',
}: PageLayoutProps) => {
  // translate="no" 阻止浏览器翻译插件改 DOM 导致 React reconciler 崩溃
  return (
    <div
      translate='no'
      className={`jw-root${padded ? ' view' : ''}${className ? ` ${className}` : ''}`}
    >
      {children}
    </div>
  );
};

export default PageLayout;
