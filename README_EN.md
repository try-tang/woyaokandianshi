<div align="center">

[![English Doc](https://img.shields.io/badge/Doc-English-blue)](README_EN.md)
[![中文文档](https://img.shields.io/badge/文档-中文-blue)](README.md)

</div>

---

# WoyaoKanDianshi · JunYan UI Edition

<div align="center">
  <img src="public/logo.png" alt="WoyaoKanDianshi Logo" width="120">
</div>

> 🎬 **WoyaoKanDianshi** ("I want to watch TV") is a video aggregation and playback platform rebuilt on top of **LunaTV Enhanced Edition**. The entire interface follows the visual language of **JunYan Movie (carefreestars.dynv6.net)**: a pure black page with light-grey content layers, brand blue used only for "now playing / clickable" elements, a full-width hero carousel above horizontally scrolling 2:3 portrait poster rows, a bottom tab bar on phones and a horizontal top nav on desktop. All upstream capabilities — sources, live TV, danmaku, netdisk, player, admin tools — are preserved.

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

## 📢 About

This project is an interface-focused derivative of **LunaTV Enhanced Edition**, tracking upstream version **v6.6.5**. The difference is limited to the **visual and interaction layer**; business logic, APIs and persistence are untouched, so upstream deployment instructions, environment variables and feature flags apply unchanged.

No new runtime dependency is introduced: every design token lives in a single stylesheet, `src/styles/target-ui.css`. Pages and components are re-shelled, not re-wired.

## ⚠️ Disclaimer

This project is for learning and research only, not for commercial use. All video content comes from third-party platforms; this project stores no video files. Users bear full responsibility for any legal consequences of using it.

## 💡 What was rebuilt

### 🎨 Design tokens

- **Colour**: `--bg #08080a` page, `--surface #16161c` content layer, `--brand #00a6ff` accent, `--gold #ffc44d` rating badge, `--hot #ff5a5f` hot badge; three text levels `--txt / --txt-2 / --txt-3`
- **Shape**: `--r-s 6px` / `--r-m 10px` / `--r-l 16px`, minimum 40px hit area
- **Layout**: `--maxw 1240px`, top bar `--top-h 54px`, bottom tab bar `--tab-h 56px`
- **Implementation**: one `target-ui.css` (2843 lines / 435 rules) scoped by `.jw-root` in `layout.tsx`; the Tailwind config is untouched

### 🧭 Shell and navigation

- **TopBar**: `君` square logo plus site name, four view buttons (Home / Search / Rank / Mine), a pseudo search box, date, "shuffle" and admin entry
- **Scroll state**: transparent over the hero before scrolling, solid frosted glass (`.is-solid`) after
- **Responsive**: horizontal top nav at ≥900px, bottom tab bar with SVG icons on small screens
- **SiteFooter**: copyright line plus TV edition and download links

### 🏠 Home

- **Hero carousel**: `JwHero` with two slides (movie / series), arrows, dots, fed by the daily and random endpoints
- **Poster rows**: `JwRow` horizontal scroller with a gold bar in the title and a "more ›" link; `JwPoster` is 2:3 portrait with a first-letter fallback, gold rating badge, two-line title and a "year · region" subtitle
- **Skeletons**: `.pcard.sk` placeholders match real card dimensions to avoid layout shift

### 🎬 Play page

- **Shell** `JwPlayPageShell`: wraps the player in the `.modal#play-modal` structure — title bar (name + fullscreen + close), subtitle (year · type · episode progress), body, and a bottom action bar
- **Action bar**: status line, audio reset, source switch (14 lines shown, expandable), previous/next episode, episode picker, download and quality — all `.chip` pills
- **Player**: still **ArtPlayer + HLS.js** (upstream implementation); only the frame becomes `.jw-player-host` (16:9, black)
- **Loading**: `VideoLoadingOverlay` is a dark pill with a brand-blue spinner, distinguishing "switching source" from "loading video"

### 🧩 Other pages

- **Search / Rank / Mine**: shared `.view-head` and card grids; Mine keeps watch history, watchlist and the service list (request, tip, message board, notice, shorts, download, TV edition, admin)
- **Live**: `.jw-live-page` header (channel name, direct/proxy toggle, collapse) plus player and side channel list; type and health badges use brand blue and gold tokens
- **Download / TV edition**: static `.view-download` and `.view-tv` pages built from `.svc-item` rows
- **Admin and tools**: `admin`, `play-stats`, `emby`, `tvbox`, `source-browser`, `release-calendar`, `crash-logs`, `watch-room`, `oidc-register` keep their original light Tailwind markup and are darkened by a compatibility layer under `.jw-root` covering 1000+ utility classes

### 🗂️ Code layout

- New components: `src/components/{TopBar,BottomTabs,SiteFooter,NavigationShell,JwHero,JwRow,JwPoster,JwModals,PageLayout}.tsx`, `src/components/views/*`, `src/components/play/*`
- New helpers: `src/lib/jw-storage.ts` (history / watchlist in localStorage), `jw-format.ts` (poster proxy, duration), `jw-view.ts` (standalone route detection), `jw-track.ts` (analytics)
- Archived: seven legacy components under `src/components/_legacy/` are no longer referenced

## 🚀 Quick start

### 🐳 Docker Compose (recommended)

A prebuilt multi-arch image is published on GitHub Container Registry — no local build needed.

**1. Create the directory and fetch the compose file**

```bash
mkdir woyaokandianshi && cd woyaokandianshi
curl -O https://raw.githubusercontent.com/try-tang/woyaokandianshi/main/docker-compose.yml
curl -o .env https://raw.githubusercontent.com/try-tang/woyaokandianshi/main/.env.example
```

**2. Set your own credentials** — edit `.env`:

```env
USERNAME=admin
PASSWORD=change-me
```

**3. Start it**

```bash
docker compose up -d
docker compose logs -f
```

Open `http://localhost:8080`. The default host port is **8080**; to change it, edit `"8080:3000"` in the compose file (for example `"9000:3000"`).

**`docker-compose.yml`** (already in the repo root):

```yaml
services:
  woyaokandianshi:
    image: ghcr.io/try-tang/lunatv:latest
    # To build locally from source, comment out `image` and uncomment:
    # build:
    #   context: .
    #   dockerfile: Dockerfile
    container_name: woyaokandianshi
    restart: unless-stopped
    ports:
      - "8080:3000"          # host:container, container side is fixed at 3000
    env_file:
      - .env
    environment:
      NODE_ENV: production
      HOSTNAME: 0.0.0.0
      PORT: "3000"
      NEXT_PUBLIC_STORAGE_TYPE: ${NEXT_PUBLIC_STORAGE_TYPE:-file}
    volumes:
      - ./data:/app/data             # config, sources, user data — survives container deletion
      - ./video-cache:/app/video-cache  # video cache, safe to wipe
    healthcheck:
      test: ["CMD-SHELL", "node -e \"fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))\""]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
```

**Common commands**

```bash
docker compose ps               # status
docker compose logs -f          # follow logs
docker compose restart          # restart
docker compose down             # stop and remove container (./data stays)
docker compose pull && docker compose up -d   # upgrade to latest image
```

**Image reference**

| Item | Value |
| --- | --- |
| Image | `ghcr.io/try-tang/lunatv:latest` |
| Architectures | `linux/amd64`, `linux/arm64` (multi-arch manifest) |
| Other tags | `dev`, `6.6.5`, `sha-<commit>` |
| Container port | `3000` |
| Data dir | `/app/data` |
| Cache dir | `/app/video-cache` |

Images are built automatically by GitHub Actions ([`.github/workflows/docker-image.yml`](.github/workflows/docker-image.yml)) on every push to `main`.

**If the pull is rejected as unauthorized** (GHCR may default to private):

```bash
echo $GITHUB_TOKEN | docker login ghcr.io -u YOUR_GITHUB_USER --password-stdin
```

Or build from source instead: comment out `image:`, uncomment `build:`, then `docker compose up -d --build`.

**Single-command alternative** (no compose file):

```bash
docker run -d \
  --name woyaokandianshi \
  --restart unless-stopped \
  -p 8080:3000 \
  -e USERNAME=admin \
  -e PASSWORD=change-me \
  -e NEXT_PUBLIC_STORAGE_TYPE=file \
  -v "$(pwd)/data:/app/data" \
  -v "$(pwd)/video-cache:/app/video-cache" \
  ghcr.io/try-tang/lunatv:latest
```

> ⚠️ Any variable prefixed with `NEXT_PUBLIC_` is inlined at **build time**; changing it requires rebuilding the image (`docker compose up -d --build` on the source-build route). Runtime variables such as `USERNAME`, `PASSWORD` and `SITE_BASE` only need a container recreate (`docker compose up -d`).

### 🧑‍💻 Local development

```bash
git clone https://github.com/try-tang/woyaokandianshi.git
cd woyaokandianshi
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://localhost:8080`. For a production build: `pnpm build && pnpm start`.

**Full deployment guide**: [docs/deployment/DEPLOYMENT.md](docs/deployment/DEPLOYMENT.md)

## 📚 Documentation

### Core

- 📖 [Docs hub](docs/README.md)
- 🚀 [Deployment](docs/deployment/DEPLOYMENT.md)
- ⚙️ [Configuration](docs/deployment/CONFIGURATION.md)
- 📱 [Mobile](docs/mobile/MOBILE.md)

### Features

- 🤖 [AI features](docs/features/AI_FEATURES.md)
- 📥 [Download](docs/features/DOWNLOAD_FEATURES.md)
- 📺 [Virtual scroll](docs/features/VIRTUAL_SCROLL_GUIDE.md)
- 🎥 [Watch room](docs/deployment/WATCH_ROOM_DEPLOYMENT.md)

### Integrations

- 🎬 [Emby](docs/integration/EMBY_GUIDE.md)
- 📺 [TVBox](docs/integration/TVBOX.md)
- 🔒 [TVBox security](docs/integration/TVBOX_SECURITY.md)

### Authentication

- 🔐 [OIDC](docs/authentication/OIDC_SETUP.md)
- 💬 [Telegram](docs/authentication/TELEGRAM_AUTH.md)
- 🌐 [Trusted network](docs/authentication/TRUSTED_NETWORK.md)

### Advanced

- 🔧 [Proxy](docs/advanced/PROXY_CONFIG.md)
- 🚫 [Ad filter](docs/advanced/CUSTOM_AD_FILTER.md)
- ⏭️ [Skip controller](docs/advanced/SKIP_CONTROLLER_GUIDE.md)

## 🗺️ Routes

| Route | Purpose |
| --- | --- |
| `/` | Home: hero carousel and three poster rows |
| `/search` | Multi-source search (`?q=`) |
| `/rank` | Rankings |
| `/mine` | History, watchlist, services |
| `/play` | Player (`?source=&id=&ep=`) |
| `/douban` | Douban browsing |
| `/shortdrama` | Private short dramas |
| `/download` | Client download notes |
| `/tv` | TV edition notes |
| `/live` | IPTV live |
| `/admin` | Admin console |
| `/watch-room` | Watch party |
| `/source-browser` | Source subscriptions |
| `/tvbox` | TVBox diagnostics |
| `/emby` | Emby library |
| `/play-stats` | Playback stats |
| `/release-calendar` | Release calendar |
| `/crash-logs` | Crash logs |
| `/login` `/register` `/oidc-register` | Auth |

## 🔧 Tech stack

- **Framework**: Next.js 16.3.6 + React 19.3.0
- **Language**: TypeScript 5.8.3
- **Styling**: TailwindCSS 4.1.18 plus the custom token layer `src/styles/target-ui.css`
- **Player**: ArtPlayer 5.4.0 + HLS.js 1.7.3
- **Data**: TanStack Query 5.103.1
- **Storage**: Upstash Redis / Kvrocks / SQLite
- **Deploy**: Docker / Vercel / Render / Tencent EdgeOne

## ⚖️ Differences from upstream

| Area | LunaTV Enhanced Edition | This project |
| --- | --- | --- |
| Theme | light/dark pair, MUI look | dark only, black page with brand blue via `.jw-root` tokens |
| Navigation | sidebar plus top bar | 54px top bar, 56px bottom tabs on mobile |
| Home | hero plus category blocks | hero carousel plus 2:3 poster rows |
| Play | player plus info panel | `.modal#play-modal` shell with `.chip` action bar |
| Player | ArtPlayer 5.4.0 | same ArtPlayer (unchanged) |
| Routing | multi-route | still multi-route (no single-page `#view-*`) |
| Fullscreen | inside the player | shell exposes `expanded`, `.is-expanded` not wired yet |

## 📜 Changelog

See [CHANGELOG](CHANGELOG) for upstream changes and [README-JW.md](README-JW.md) for this UI rewrite.

## 🔐 Security and privacy

See the [security documentation](docs/security/SECURITY.md).

## 📄 License

[![CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/)

Released under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).

- ✅ Share, copy and modify freely
- ✅ Give appropriate credit and link the license
- ❌ No commercial use
- ⚠️ Derivatives must be distributed under the same license

© 2025-2026 WoyaoKanDianshi & Contributors

UI language inspired by [JunYan Movie](https://carefreestars.dynv6.net/); code based on [LunaTV Enhanced Edition](https://github.com/SzeMeng76/LunaTV) / [MoonTV](https://github.com/MoonTechLab/LunaTV).

## 🙏 Credits

### Upstream projects

- [LunaTV Enhanced Edition](https://github.com/SzeMeng76/LunaTV) — direct upstream
- [MoonTV](https://github.com/MoonTechLab/LunaTV) — original project
- [Selene](https://github.com/MoonTechLab/Selene) / [Selene-TV](https://github.com/MoonTechLab/Selene-TV) — official mobile and Android TV clients
- [LibreTV](https://github.com/LibreSpark/LibreTV) — inspiration

### Dependencies

- [Next.js](https://nextjs.org/), [ArtPlayer](https://github.com/zhw2590582/ArtPlayer), [HLS.js](https://github.com/video-dev/hls.js), [TanStack Virtual](https://github.com/TanStack/virtual), [Tailwind CSS](https://tailwindcss.com/)

### Data sources

- [Douban](https://movie.douban.com/), [TMDB](https://www.themoviedb.org/), [Bangumi](https://bangumi.tv/)

### Design references

- **[JunYan Movie](https://carefreestars.dynv6.net/)** — source of all colours, layout and interaction language
- **[MoonTVPlus](https://github.com/mtvpls/MoonTVPlus)** — watch-party sync and mobile optimisations
- **[DecoTV](https://github.com/Decohererk/DecoTV)** — TVBox security, performance, UI ideas

### Thanks

- Every site offering free media APIs
- All open-source contributors
- Everyone who uses and reports issues

---

<div align="center">

**If this project helps you, please leave a ⭐ Star!**

Made with ❤️ by WoyaoKanDianshi

</div>
