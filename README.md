# 我要看电视

> 基于 [LunaTV Enhanced Edition](https://github.com/SzeMeng76/LunaTV) 的界面与交互重制版。
> 视觉与页面结构严格对照 **君砚影视（carefreestars.dynv6.net）** 重绘：纯黑底 + 浅灰内容层、只有「可点 / 在看」出现品牌蓝、顶栏滚动前后两种形态、手机底部标签栏 / ≥900px 顶部横向导航、2:3 竖版海报墙 + 金色评分角标。

## 与上游的差异

**只改皮肤与页面结构，业务逻辑（源管理、聚合搜索、直播、网盘、弹幕、统计、用户体系）全部沿用上游实现。**

| 层 | 文件 | 说明 |
| --- | --- | --- |
| 设计令牌 | `src/styles/target-ui.css`（2822 行） | 全部颜色 / 圆角 / 间距走 CSS 变量：`--bg #08080a`、`--surface #16161c`、`--surface-2 #1e1e26`、`--line rgba(255,255,255,.075)`、`--txt-2 rgba(255,255,255,.66)`、`--brand #00a6ff`、`--gold #ffc44d`、`--r-l 16px` |
| 外壳 | `src/components/PageLayout.tsx`、`TopBar.tsx`、`BottomTabs.tsx`、`NavigationShell.tsx`、`SiteFooter.tsx` | 顶栏滚动前透明压 banner、滚动后 `.is-solid` 实心毛玻璃 |
| 首页 | `src/components/JwHero.tsx`、`JwRow.tsx`、`JwPoster.tsx`、`views/HomeView.tsx` | 大 banner 轮播 → 横滑海报墙 |
| 播放页 | `src/components/play/JwPlayPageShell.tsx` | 复刻 `#play-modal`：标题栏 / 字幕行 / `.player-bar`（线路、选集、画质、下载、收藏） |
| 弹层 | `src/components/JwModals.tsx` | 站长通知 / 赞赏 / 求片 / 短剧密码 |
| 各业务页 | `src/app/**/page.tsx` | 全部换成 `.view-head` + 卡片 + `.chip` 体系 |

## 路由

`/` 首页 · `/search` 搜索 · `/rank` 榜单 · `/mine` 我的 · `/play` 播放 · `/douban` 豆瓣 · `/shortdrama` 私密短剧 · `/download` 软件下载 · `/tv` 电视版 · `/live` 直播 · `/admin` 后台 · `/watch-room` 一起看 · `/source-browser` 源浏览 · `/tvbox` 设备诊断 · `/emby` · `/play-stats` · `/release-calendar` · `/crash-logs`

## 本地运行

```bash
pnpm install
cp .env.example .env.local     # 至少填 PASSWORD
pnpm dev                       # http://localhost:8080
```

Docker：

```bash
docker build -t kandianshi .
docker run -p 8080:3000 --env-file .env.local kandianshi
```

## 已知差异

- 播放器内核仍是 **ArtPlayer**（上游），外壳已按目标站重建；未替换成目标站的直连 hls.js 方案。
- `/play` 的「全屏」按钮目前只切换外壳状态，未挂 `#play-modal.is-expanded` 的 fixed 全屏样式。
- 目标站是单页 `#view-*` 切换，本版保留 Next 多路由（SEO 与刷新友好），视觉与交互一致。
- 后台 / 统计 / 设备类页面通过 CSS 兼容层压深（`.bg-white`、`.text-gray-*` 等 200+ 处映射到设计令牌），未逐个重写。

## 许可

沿上游 LICENSE。本项目仅做前端界面重制，不提供任何影片内容，所有资源均来自用户自行配置的采集源。
