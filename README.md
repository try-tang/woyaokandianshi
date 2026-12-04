<div align="center">

[![English Doc](https://img.shields.io/badge/Doc-English-blue)](README_EN.md)
[![中文文档](https://img.shields.io/badge/文档-中文-blue)](README.md)

</div>

---

# 我要看电视 · 君砚影视风格版

<div align="center">
  <img src="public/logo.png" alt="我要看电视 Logo" width="120">
</div>

> 🎬 **我要看电视** 是基于 LunaTV Enhanced Edition 深度二次开发的影视聚合播放平台，整套界面按 **君砚影视（carefreestars.dynv6.net）** 的视觉语言重做：纯黑底 + 内容层浅灰，只有「正在看 / 可点击」处出现品牌蓝，顶部大 banner 轮播接横滑 2:3 竖版海报墙，手机底部标签栏、桌面顶部横向导航。播放、直播、弹幕、网盘、设备等原有能力全部保留。

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-16.3.6-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19.3.0-61dafb?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8.3-3178c6?logo=typescript)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.1.18-38bdf8?logo=tailwindcss)
![ArtPlayer](https://img.shields.io/badge/ArtPlayer-5.4.0-ff6b6b)
![HLS.js](https://img.shields.io/badge/HLS.js-1.7.3-ec407a)
![License](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-green)
![Docker Ready](https://img.shields.io/badge/Docker-ready-blue?logo=docker)
![Version](https://img.shields.io/badge/Version-6.6.5-orange)

</div>

---

## 📢 项目说明

本项目是在 **LunaTV Enhanced Edition** 基础上进行的界面重制版本，上游版本号为 **v6.6.5**。与上游的差别集中在**视觉与交互层**，业务逻辑、接口、数据存储全部沿用上游实现，因此上游的部署方式、环境变量、功能开关在本项目中同样适用。

改造不引入新的运行时依赖：全部设计令牌写在单个样式表 `src/styles/target-ui.css` 中，页面与组件只换壳，不改数据流。

## ⚠️ 重要声明

本项目仅供学习交流使用，请勿用于商业用途。所有视频内容均来自第三方平台，本项目不存储任何视频文件。使用本项目产生的任何法律责任由使用者自行承担。

## 💡 界面重制要点

### 🎨 设计令牌

- **配色**：`--bg #08080a` 纯黑页面底、`--surface #16161c` 内容层、`--brand #00a6ff` 品牌蓝、`--gold #ffc44d` 评分角标、`--hot #ff5a5f` 热度标；文字分三级 `--txt / --txt-2 / --txt-3`
- **形状**：`--r-s 6px` / `--r-m 10px` / `--r-l 16px` 三档圆角，点击区不小于 40px
- **布局**：内容最大宽 `--maxw 1240px`，顶栏 `--top-h 54px`，手机底栏 `--tab-h 56px`
- **实现**：一套 `target-ui.css`（2843 行 / 435 条规则）+ `layout.tsx` 上的 `.jw-root` 作用域，不改 Tailwind 配置

### 🧭 外壳与导航

- **顶栏 TopBar**：左侧 `君` 字方块 logo + 站名，右侧「首页 / 搜索 / 榜单 / 我的」四个切换按钮、伪搜索框、日期显示、换一部与后台入口
- **滚动态**：未滚动时顶栏透明压在 banner 上，滚动后加 `.is-solid` 变实心毛玻璃
- **响应式**：≥900px 用顶部横向导航，小屏自动切成底部标签栏（`BottomTabs`，带 SVG 图标）
- **页脚 SiteFooter**：版权句 + 电视版 / 软件下载入口

### 🏠 首页

- **Hero 轮播**：`JwHero` 双张卡片（电影 / 剧集）自动轮播，左右箭头 + 圆点指示器，数据来自每日推荐与随机接口
- **海报墙**：`JwRow` 横滑轨道，每行标题带金色竖条装饰 + 「更多 ›」入口；卡片 `JwPoster` 为 2:3 竖版，左上角首字兜底、右下角金色评分角标、标题两行截断、副标题「年份 · 地区」
- **骨架屏**：加载中用与真卡完全同尺寸的 `.pcard.sk` 占位，避免布局跳动

### 🎬 播放页

- **播放器外壳** `JwPlayPageShell`：把播放器包进目标站的 `.modal#play-modal` 结构 —— 标题栏（片名 + 全屏 + 关闭）、副标题（年份 · 类型 · 集数进度）、正文区、底部操作条
- **底部操作条**：状态行、声音重置、线路切换（默认展示 14 条，「全部 N 个」可展开）、上一集 / 下一集、选集、下载、画质，全部是 `.chip` 胶囊按钮
- **播放器本体**：仍是 **ArtPlayer + HLS.js**（上游实现），只把边框、圆角、背景换成 `.jw-player-host`（16:9、纯黑）
- **加载态**：`VideoLoadingOverlay` 改为深色胶囊 + 品牌蓝转圈，文案区分「正在切换线路」与「正在加载视频」

### 🧩 其它页面

- **搜索 / 榜单 / 我的**：统一 `.view-head`（标题 + hint）与卡片网格；「我的」保留观看记录、待看清单与服务区入口（求片 / 赞赏 / 留言板 / 站长通知 / 私密短剧 / 软件下载 / 电视版 / 后台）
- **直播**：`.jw-live-page` 头部（频道名 + 直连/代理切换 + 折叠）+ 播放器 + 侧边频道列表，类型与健康度徽章改成品牌蓝与金色 token
- **下载 / 电视版**：`.view-download`、`.view-tv` 静态说明页，条目结构与目标站 `.svc-item` 一致
- **后台与工具页**：`admin`、`play-stats`、`emby`、`tvbox`、`source-browser`、`release-calendar`、`crash-logs`、`watch-room`、`oidc-register` 保留原有浅色 Tailwind 写法，由 `.jw-root` 下的**兼容层**（覆盖 1000+ 种 utility 类）统一压成深色令牌，无需逐个文件改

### 🗂️ 代码组织

- 新增组件：`src/components/{TopBar,BottomTabs,SiteFooter,NavigationShell,JwHero,JwRow,JwPoster,JwModals,PageLayout}.tsx`、`src/components/views/*`、`src/components/play/*`
- 新增工具：`src/lib/jw-storage.ts`（观看记录 / 待看，localStorage）、`jw-format.ts`（海报代理与时长格式化）、`jw-view.ts`（单页/独立路由判定）、`jw-track.ts`（埋点上报）
- 归档：`src/components/_legacy/` 下 7 个旧组件（HeroBanner / HomeClient / MobileHeader / MobileBottomNav / ModernNav / Sidebar / ContinueWatching）已无引用

## 🚀 快速开始

### 🐳 Docker Compose 部署（推荐）

现成镜像已经发布在 GitHub Container Registry，**不用自己构建**，拉下来就能跑。

**第一步：准备目录与 `.env`**

```bash
mkdir woyaokandianshi && cd woyaokandianshi
curl -O https://raw.githubusercontent.com/try-tang/woyaokandianshi/main/docker-compose.yml
curl -o .env https://raw.githubusercontent.com/try-tang/woyaokandianshi/main/.env.example
```

**第二步：改密码**

打开 `.env`，把这两行改成你自己的：

```env
USERNAME=admin
PASSWORD=请改成你自己的密码
```

**第三步：启动**

```bash
docker compose up -d
docker compose logs -f      # 看启动日志，Ctrl+C 退出查看
```

浏览器打开 `http://localhost:8080` 即可。默认端口 **8080**，想换成 9000 就把 compose 里 `"8080:3000"` 改成 `"9000:3000"`。

**`docker-compose.yml` 内容如下**（仓库根目录已带此文件，直接改就行）：

```yaml
services:
  woyaokandianshi:
    image: ghcr.io/try-tang/lunatv:latest
    # 想从源码本地构建，注释上面 image，取消下面两行注释：
    # build:
    #   context: .
    #   dockerfile: Dockerfile
    container_name: woyaokandianshi
    restart: unless-stopped
    ports:
      - "8080:3000"          # 左边宿主机端口可改，右边固定 3000
    env_file:
      - .env
    environment:
      NODE_ENV: production
      HOSTNAME: 0.0.0.0
      PORT: "3000"
      NEXT_PUBLIC_STORAGE_TYPE: ${NEXT_PUBLIC_STORAGE_TYPE:-file}
    volumes:
      - ./data:/app/data             # 配置、片源、用户数据，删容器不丢
      - ./video-cache:/app/video-cache  # 视频缓存，可随时清空
    healthcheck:
      test: ["CMD-SHELL", "node -e \"fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))\""]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
```

**常用命令**

```bash
docker compose ps               # 看状态
docker compose logs -f          # 跟日志
docker compose restart          # 重启
docker compose down             # 停止并删除容器（data 目录不受影响）
docker compose pull && docker compose up -d   # 升级到最新镜像
```

**镜像说明**

| 项目 | 值 |
| --- | --- |
| 镜像地址 | `ghcr.io/try-tang/lunatv:latest` |
| 架构 | `linux/amd64`、`linux/arm64`（多架构合并，群晖 / 树莓派 / Apple Silicon 都能拉） |
| 其他标签 | `dev`、`6.6.5`、`sha-<commit>` |
| 容器内端口 | `3000` |
| 数据目录 | `/app/data` |
| 缓存目录 | `/app/video-cache` |

镜像由 GitHub Actions 自动构建（[`.github/workflows/docker-image.yml`](.github/workflows/docker-image.yml)），每次推 `main` 自动出 `latest`。

**如果拉镜像提示未授权**（GHCR 有时默认私有）：

```bash
echo $GITHUB_TOKEN | docker login ghcr.io -u 你的GitHub用户名 --password-stdin
```

或者直接改用源码构建：把 compose 里 `image:` 注释掉、`build:` 两行放开，然后 `docker compose up -d --build`。

**一次性的 `docker run` 写法**（不用 compose 文件）：

```bash
docker run -d \
  --name woyaokandianshi \
  --restart unless-stopped \
  -p 8080:3000 \
  -e USERNAME=admin \
  -e PASSWORD=你的密码 \
  -e NEXT_PUBLIC_STORAGE_TYPE=file \
  -v "$(pwd)/data:/app/data" \
  -v "$(pwd)/video-cache:/app/video-cache" \
  ghcr.io/try-tang/lunatv:latest
```

> ⚠️ 环境变量里凡是以 `NEXT_PUBLIC_` 开头的，都在**构建期**写进前端代码，改完必须重新构建镜像（源码构建路线的 `docker compose up -d --build`）。`USERNAME`、`PASSWORD`、`SITE_BASE` 这类是运行期变量，改完 `docker compose up -d` 重建容器就生效。

### 🧑‍💻 本地开发

```bash
git clone https://github.com/try-tang/woyaokandianshi.git
cd woyaokandianshi
pnpm install
cp .env.example .env.local
pnpm dev
```

打开 `http://localhost:8080`。生产构建用 `pnpm build && pnpm start`。

**详细部署指南**：[查看完整部署文档](docs/deployment/DEPLOYMENT.md)

## 📚 文档导航

### 核心文档

- 📖 [完整文档中心](docs/README.md) - 所有文档的导航页
- 🚀 [部署指南](docs/deployment/DEPLOYMENT.md) - Docker、Vercel 等部署方式
- ⚙️ [配置说明](docs/deployment/CONFIGURATION.md) - 环境变量和功能配置
- 📱 [移动端使用](docs/mobile/MOBILE.md) - 移动端 APP 和 AndroidTV 使用

### 功能文档

- 🤖 [AI 功能详解](docs/features/AI_FEATURES.md)
- 📥 [下载功能](docs/features/DOWNLOAD_FEATURES.md)
- 📺 [虚拟滚动指南](docs/features/VIRTUAL_SCROLL_GUIDE.md)
- 🎥 [观影房部署](docs/deployment/WATCH_ROOM_DEPLOYMENT.md)

### 集成指南

- 🎬 [Emby 集成](docs/integration/EMBY_GUIDE.md)
- 📺 [TVBox 集成](docs/integration/TVBOX.md)
- 🔒 [TVBox 安全](docs/integration/TVBOX_SECURITY.md)

### 认证配置

- 🔐 [OIDC 认证](docs/authentication/OIDC_SETUP.md)
- 💬 [Telegram 认证](docs/authentication/TELEGRAM_AUTH.md)
- 🌐 [可信网络](docs/authentication/TRUSTED_NETWORK.md)

### 高级配置

- 🔧 [代理配置](docs/advanced/PROXY_CONFIG.md)
- 🚫 [广告过滤](docs/advanced/CUSTOM_AD_FILTER.md)
- ⏭️ [跳过控制器](docs/advanced/SKIP_CONTROLLER_GUIDE.md)

## 🗺️ 页面路由

| 路由 | 说明 |
| --- | --- |
| `/` | 首页：Hero 轮播 + 三行海报墙 |
| `/search` | 搜索（多片源聚合，`?q=`） |
| `/rank` | 榜单 |
| `/mine` | 我的：观看记录、待看、服务区 |
| `/play` | 播放页（`?source=&id=&ep=`） |
| `/douban` | 豆瓣分类浏览 |
| `/shortdrama` | 私密短剧 |
| `/download` | 软件下载说明 |
| `/tv` | 电视版说明 |
| `/live` | IPTV 直播 |
| `/admin` | 管理后台 |
| `/watch-room` | 多人观影房 |
| `/source-browser` | 片源订阅管理 |
| `/tvbox` | TVBox 设备诊断 |
| `/emby` | Emby 私有库 |
| `/play-stats` | 播放统计 |
| `/release-calendar` | 发布日历 |
| `/crash-logs` | 崩溃日志 |
| `/login` `/register` `/oidc-register` | 认证 |

## 🔧 技术栈

- **前端框架**：Next.js 16.3.6 + React 19.3.0
- **开发语言**：TypeScript 5.8.3
- **样式方案**：TailwindCSS 4.1.18 + 自研设计令牌层 `src/styles/target-ui.css`
- **视频播放**：ArtPlayer 5.4.0 + HLS.js 1.7.3
- **状态管理**：TanStack Query 5.103.1
- **数据库**：Upstash Redis / Kvrocks / SQLite（三种存储后端可选）
- **部署方案**：Docker / Vercel / Render / 腾讯云 EdgeOne

## ⚖️ 与上游的差异

| 方面 | 上游 LunaTV Enhanced Edition | 本项目 |
| --- | --- | --- |
| 视觉 | 浅色/深色双主题，MUI 风格 | 单一深色，纯黑底 + 品牌蓝，`.jw-root` 令牌层 |
| 顶栏 | 侧边栏 + 顶部混合导航 | 54px 顶栏 + 手机底部 56px 标签栏 |
| 首页 | Hero + 分类分区 | Hero 轮播 + 横滑 2:3 海报墙 |
| 播放页 | 播放器 + 信息面板 | `.modal#play-modal` 外壳 + `.chip` 操作条 |
| 播放器 | ArtPlayer 5.4.0 | 同为 ArtPlayer（未替换） |
| 路由 | 多路由 | 同为多路由（未改成单页 `#view-*`） |
| 全屏 | 播放器内全屏 | 外壳已暴露 `expanded` 状态，尚未接 `.is-expanded` |

## 📜 更新日志

查看 [CHANGELOG](CHANGELOG) 了解所有版本更新内容；本项目的界面改造记录见 [README-JW.md](README-JW.md)。

## 🔐 安全与隐私

详细的安全配置和隐私保护说明请查看 [安全文档](docs/security/SECURITY.md)。

## 📄 License

[![CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/)

本项目采用 [CC BY-NC-SA 4.0 协议](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans) 开源。

**这意味着**：

- ✅ 您可以自由地分享、复制和修改本项目
- ✅ 您必须给予适当的署名，提供指向本许可协议的链接
- ❌ 您不得将本项目用于商业目的
- ⚠️ 若您修改、转换或以本项目为基础进行创作，您必须以相同的许可协议分发您的作品

© 2025-2026 我要看电视 & Contributors

界面语言参考 [君砚影视](https://carefreestars.dynv6.net/)；代码基于 [LunaTV Enhanced Edition](https://github.com/SzeMeng76/LunaTV) / [MoonTV](https://github.com/MoonTechLab/LunaTV) 进行二次开发。

## 🙏 致谢

### 原始项目

- [LunaTV Enhanced Edition](https://github.com/SzeMeng76/LunaTV) — 本项目直接上游
- [MoonTV](https://github.com/MoonTechLab/LunaTV) — 项目原始版本
- [Selene](https://github.com/MoonTechLab/Selene) — 官方移动端 APP（iOS / Android 手机）
- [Selene-TV](https://github.com/MoonTechLab/Selene-TV) — 官方 Android TV 客户端，针对遥控器设备优化
- [LibreTV](https://github.com/LibreSpark/LibreTV) — 灵感来源

### 核心依赖

- [Next.js](https://nextjs.org/) — React 框架
- [ArtPlayer](https://github.com/zhw2590582/ArtPlayer) — 强大的网页视频播放器
- [HLS.js](https://github.com/video-dev/hls.js) — HLS 流媒体支持
- [TanStack Virtual](https://github.com/TanStack/virtual) — 虚拟滚动组件
- [Tailwind CSS](https://tailwindcss.com/) — CSS 框架

### 数据源与服务

- [豆瓣](https://movie.douban.com/) — 影视信息数据
- [TMDB](https://www.themoviedb.org/) — 电影数据库
- [Bangumi](https://bangumi.tv/) — 动漫信息

### 设计与实现参考

- **[君砚影视](https://carefreestars.dynv6.net/)** — 本项目全部视觉、配色、版式与交互语言的来源
- **[MoonTVPlus](https://github.com/mtvpls/MoonTVPlus)** — 观影室同步播放、移动端优化等功能实现参考
- **[DecoTV](https://github.com/Decohererk/DecoTV)** — TVBox 安全策略、性能优化、UI 设计等实现参考

感谢这些项目及其作者的开源贡献和优秀实现！

### 特别感谢

- 所有提供免费影视接口的站点
- 开源社区的贡献者们
- 使用并反馈问题的用户们

---

<div align="center">

**如果这个项目对你有帮助，请给个 ⭐ Star 支持一下！**

Made with ❤️ by 我要看电视

</div>
