# 君砚影视风改造说明（LunaTV / SzeMeng76）

本仓库是 [SzeMeng76/LunaTV](https://github.com/SzeMeng76/LunaTV)（MoonTechLab/LunaTV 的 fork，v6.6.5）的改造版，
界面与主要交互按 [carefreestars.dynv6.net](https://carefreestars.dynv6.net/) 复刻：
纯黑底 + 内容层浅灰，只有「在看 / 可点」的地方出现品牌蓝；顶部悬浮栏、大 banner 轮播、
横滑 2:3 海报墙（金色评分角标）、手机底部标签栏（≥900px 换成顶部导航）。

## 一、怎么跑

```bash
pnpm install
pnpm dev        # 或 pnpm build && pnpm start
```

环境变量沿用 LunaTV 原有 .env（PASSWORD、NEXT_PUBLIC_STORAGE_TYPE、TMDB/豆瓣代理等）。
站点名与副标题可覆盖：

```
NEXT_PUBLIC_SITE_NAME=君砚影视
```

## 二、改造了哪些东西

### 1. 新增的设计层（可整体替换，不侵入原有逻辑）

| 文件 | 作用 |
| --- | --- |
| `src/styles/target-ui.css` | 目标站 ui.css 的完整移植：`:root` 变量（`--bg/--surface/--txt/--brand/--gold/--hot/--r-s/--r-m/--r-l/--top-h/--tab-h/--safe-t/--safe-b/--maxw`）、`.topbar`、`.hero*`、`.pcard*`、`.tabbar`、`.view`、`.sr-*`、`.results-*`、`.rank-grid`、`.mine-*`、`.svc`、`.modal*`、`.jw-modal*`、`.jw-auth*`、`.player-*`、`.player-loading/.pl-card`，以及后台页面的浅色 Tailwind → 深色 token 兼容层 |
| `src/app/globals.css` | 改为 `@import 'tailwindcss'` → `@import '../styles/target-ui.css'` → artplayer 样式；`@theme` 换成目标站色板；强制深色 |
| `src/components/TopBar.tsx` | 目标站顶栏：logo（首字方块 + 站点名）、4 个主导航、搜索框、日期、右侧（AI / 设置 / 换一部 / 后台） |
| `src/components/BottomTabs.tsx` | 手机底部 4 个 tab（含 `useBottomBarGuard()`，用 visualViewport 修 `--vv-gap`，解决移动端地址栏遮挡） |
| `src/components/SiteFooter.tsx` | 页脚两行：数据来源说明 + 电视版 / 软件下载入口 |
| `src/components/JwPoster.tsx` / `JwRow.tsx` / `JwHero.tsx` | 海报卡（`.pcard`）/ 横向行（`.row`）/ 大 banner 轮播（`.hero`） |
| `src/components/JwModals.tsx` | 求片 / 赞赏支持 / 赞赏留言板 / 站长通知 四个弹窗 |
| `src/lib/jw-storage.ts` / `jw-format.ts` / `jw-view.ts` / `jw-track.ts` | 本地观看记录与待看（键名沿用目标站 `jw_history_v1` / `jw_watchlist_v1` / `jw_sid`）、色相与评分配色、路由分组、埋点 |
| `src/app/api/track/route.ts` | 接收 `{ty,sid,d}` 埋点（pv / view / search / hb），计数落库 |

### 2. 页面

| 路由 | 说明 |
| --- | --- |
| `/` | 首页：大 banner（豆瓣热门电影 + 热门剧集）+ 三行海报墙（豆瓣热门电影 / 热门剧集 / 豆瓣高分），右上「↻」随机换一部 |
| `/search` | 搜索两态：未搜时是引导页（联合搜索说明 + 示例词），搜后是行式结果列表 + 分页；原多模式搜索页保留为 `src/app/search/LegacySearchClient.tsx` |
| `/rank` | 豆瓣榜单：分组 tab + 榜单 chip + 6 列（≥1100px 7 列）榜单网格 |
| `/mine` | 我的：本机观看记录 / 待看（不上传服务器）+ 8 项服务区（求片 / 赞赏 / 留言板 / 通知 / 私密短剧 / 软件下载 / 电视版 / 后台） |
| `/douban` | 分类浏览：电影 / 剧集 × 各标签，用榜单网格承载 |
| `/play` | 播放页：目标站播放器外壳（标题栏 + 线路 / 选集 / 画质 / 下载 / 收藏）+ 详情面板 |
| `/live` | 直播：播放器 + 右侧频道/源列表 |
| `/shortdrama` | 私密短剧 |
| `/download` `/tv` | 软件下载说明、电视版使用说明 |
| `/login` `/register` `/oidc-register` `/warning` `/source-test` | 认证与工具页，统一 `.jw-auth` 卡片样式 |
| `/admin` `/play-stats` `/crash-logs` `/tvbox` `/source-browser` `/emby` `/release-calendar` `watch-room` | 后台与工具页：结构不动，配色走 `target-ui.css` 的兼容层压深 |

### 3. 被归档的旧组件

`_legacy/`：`ModernNav`、`MobileHeader`、`MobileBottomNav`、`Sidebar`、`HomeClient`、`HeroBanner`、`ContinueWatching`
（已无任何 import，保留备查）。

## 三、已知差异 / 待办

- 播放器仍是 LunaTV 的 artplayer 实现（目标站是自写 hls 播放器），外观套了目标站的壳，功能键沿用 LunaTV 的线路/选集/画质/下载。
- `/play` 的全屏按钮目前只切换外壳状态，未接 `#play-modal.is-expanded` 的真实全屏类。
- 目标站的 `/shorts`、`/download`、`/tv`、`/admin` 是独立页面，这里分别对应 `/shortdrama`、`/download`、`/tv`、`/admin`。
- 埋点只做了计数与最近搜索，没有做后台可视化面板。
- 本次改造在无 Node 环境下完成，未跑过 `next build`；上线前请先 `pnpm install && pnpm build` 校验类型与 Tailwind 任意值类是否正常生成。

## 四、快速回滚

原始 SzeMeng76/LunaTV 源码压缩包：同目录 `SzeMeng76-LunaTV-main.zip`；
改造过程中的逐页快照在 `_rework_bak/`（`play_final_snapshot.tsx`、`live_final_snapshot.tsx`、`sb_final_snapshot.tsx` 以及各页 `.orig.tsx`）。
