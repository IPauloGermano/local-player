<div align="center">

<img src="assets/icon.svg" alt="Local Player logo" width="88" height="88" />

# Local Player

**Local-first, offline media player for courses, modules, and video libraries — zero telemetry, zero build step.**

[![CI](https://github.com/IPauloGermano/local-player/actions/workflows/ci.yml/badge.svg)](https://github.com/IPauloGermano/local-player/actions/workflows/ci.yml)
[![Latest Release](https://img.shields.io/github/v/release/IPauloGermano/local-player)](https://github.com/IPauloGermano/local-player/releases/latest)
[![Node >=20](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](package.json)
[![Platform](https://img.shields.io/badge/platform-Linux%20%7C%20Windows-0078D4)](#quick-start)

**English** · [Português](README.pt-BR.md)

<br />

<img src="docs/images/home.png" alt="Local Player home screen with continue watching, progress overview, and course cards" width="900" />

</div>

---

## Why Local Player?

Most media players lose track of your place across folders, and cloud course platforms lock you into an internet connection. **Local Player** turns any local folder, external drive, USB stick, or SD card into a structured, private learning library — served directly from disk with **Node.js + Express** and a vanilla JS SPA (**no build step**), packaged as standalone **Linux (AppImage)** and **Windows (portable / NSIS)** desktop apps.

- **Instant boot & local-first storage**: persistent per-library tree cache (`data/tree-cache-<libId>.json`), atomic progress writes with rolling backups, and zero telemetry.
- **Built for courses & study**: hierarchical topics, lesson-only sidebar (supporting files stay in *Lesson materials*), auto-resume, auto-complete (>95%), and accent-insensitive search.
- **Resilient playback**: direct HTTP Range streaming for native codecs, reactive on-demand **FFmpeg** fallback transcoding only when `<video>` fails to play, **300% Web Audio boost** with voice normalizer & anti-clipping limiter, playback speed (0.5×–2×), theater mode, and customizable shortcuts.
- **Optional offline AI & study tools**: local **whisper.cpp** transcription (P0–P3 queue), subtitle editor and LLM translation, streaming **AI Tutor** with paginated document extraction/OCR and safe web search, plus generated quizzes and 3D flashcards.
- **Hardened by default**: binds to `127.0.0.1`, enforces anti-CSRF/DNS-rebinding checks, canonical path and symlink containment, anti-SSRF with DNS pinning, and server-only masked API keys.

<details>
<summary><strong>More screenshots</strong></summary>

<br />

| Player with subtitles | Mobile layout |
| :---: | :---: |
| <img src="docs/images/player.png" alt="Video player with custom controls and subtitles" width="520" /> | <img src="docs/images/home-mobile.png" alt="Responsive mobile home screen" width="240" /> |

</details>

---

## Quick Start

| Option | Best for | How to run |
| :--- | :--- | :--- |
| **Linux AppImage** | Zero-setup desktop | Download `LocalPlayer.AppImage` from [Releases](https://github.com/IPauloGermano/local-player/releases/latest), `chmod +x`, run |
| **Windows Portable** | Zero-setup desktop / USB | Download `LocalPlayer-*-Windows.exe` from [Releases](https://github.com/IPauloGermano/local-player/releases/latest) and run |
| **Web (from source)** | Browsers, LAN / TVBox, devs | `npm ci` → `npm start` (`http://127.0.0.1:4173`) |
| **Electron Desktop (dev)** | Native window from source | `npm ci` → `npm run start:desktop` |
| **Linux Background** | No open terminal window | `./local-player.sh` (`./stop.sh` to stop) |

### Requirements (running from source)

- **OS**: Linux or Windows
- **Node.js**: 20+
- **Browser**: Firefox, Chrome, Chromium, Brave, or Edge
- **FFmpeg / FFprobe** *(optional)*: fallback transcoding and audio extraction for subtitles
- **whisper.cpp** *(optional)*: local offline transcription (see [Whisper Guide](docs/whisper.md))

### Install from source

Place the app folder inside the parent directory of your default library (the root is inferred dynamically, never hardcoded):

```text
My Library/
├── Programming (TP)/        ← topic (ends with (TP) or contains a .topic file)
│   └── Node.js Course/      ← course
│       ├── 01 - Intro.mp4   ← lesson (sidebar)
│       └── slides.pdf       ← supporting file ("Lesson materials")
├── Design Course/
└── _LocalPlayer/            ← app directory (any name)
```

```bash
npm ci                       # reproducible install from package-lock.json
# Tip: on external FAT/exFAT drives use: npm install --no-bin-links
npm start                    # starts at http://127.0.0.1:4173
```

> **Offline AI models**: place Whisper ggml files (e.g., `ggml-small.bin`) in a `models/` folder next to the AppImage / `.exe` (or point `WHISPER_MODEL_DIR` to them). Large binaries and models are never committed to Git.

---

## Configuration

All environment variables are optional:

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `4173` | HTTP server port |
| `HOST` | `127.0.0.1` | Listen address (`0.0.0.0` enables LAN access; see [Security](#security)) |
| `LP_REMOTE_ADMIN` | *(unset)* | Set to `1` to allow remote admin routes when authenticated |
| `LP_ADMIN_TOKEN` | *(unset)* | Bearer / `x-admin-token` secret required when `LP_REMOTE_ADMIN=1` |
| `LP_ALLOWED_HOSTS` | *(unset)* | Comma-separated extra hostnames accepted by anti-DNS-rebinding check |
| `LP_DATA_DIR` | `data/` | Override runtime data directory (used by test sandboxes) |
| `LP_NO_BROWSER` | *(unset)* | `1` disables auto-opening the browser on startup |
| `LP_IDLE_TIMEOUT_MINUTES` | `30` | Auto-shutdown after inactivity (`0` disables) |
| `FFMPEG_BIN` / `FFPROBE_BIN` | `PATH` | Custom paths to FFmpeg / FFprobe binaries |
| `WHISPER_BIN` / `WHISPER_MODEL_DIR` | `bin/` / `models/` | Whisper binary and models directory |
| `MAX_CONCURRENT_AI_JOBS` | `1` | Shared heavy-job semaphore (transcoding + Whisper) |

See [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) for the full list of variables and behavior.

<details>
<summary><strong>Default Keyboard Shortcuts</strong> (all customizable in Settings → Shortcuts)</summary>

| Key | Action |
| :--- | :--- |
| `Space` | Play / Pause |
| `←` / `→` | Seek −5s / +5s |
| `J` / `L` | Seek −10s / +10s |
| `N` / `P` | Next / Previous lesson |
| `M` | Mute / Unmute |
| `,` / `.` | Decrease / Increase playback speed |
| `F` / `T` | Fullscreen / Theater mode |
| `/` / `H` | Focus search / Go to Home |

</details>

---

## Security

Local Player is designed for safe local and optional LAN usage:

- **Loopback by default**: listens on `127.0.0.1`. When binding to `HOST=0.0.0.0`, sensitive/costly endpoints (config, logs, library management, subtitle edits/generation/translation, AI Tutor, quiz/flashcards, video search) require `LP_REMOTE_ADMIN=1` and a matching `LP_ADMIN_TOKEN` (verified with `crypto.timingSafeEqual`).
- **Anti-CSRF & DNS rebinding**: validates `Host`, `Sec-Fetch-Site`, `Origin`, and `Referer` against loopback, literal IPs, configured `HOST`, or `LP_ALLOWED_HOSTS`.
- **Filesystem containment**: canonical path checks plus symlink/junction resolution (`realpath` on files and nearest existing ancestor) block escapes from authorized libraries and protect `APP_DIR` / external `DATA_DIR`.
- **Active material isolation**: `.html`, `.svg`, `.xml`, `.js`, `.json`, etc. are always served with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
- **Anti-SSRF & credential hygiene**: web search blocks private, loopback, link-local, CGNAT, 6to4, and IPv4-mapped IPv6 ranges with DNS pinning and manual redirect checks; LLM/OCR endpoints use `redirect: "manual"` and block cloud metadata/link-local hosts; API keys remain server-side only.
- **No shell interpolation**: FFmpeg, FFprobe, Whisper, Tesseract, and `pdftoppm` are invoked strictly with argument arrays (no `shell: true`).

---

## Project Layout

```text
local-player/
├── server.js              # HTTP entry point, security middleware, lifecycle & uncaughtException guard
├── electron-main.js       # Native Electron shell (contextIsolation, hardened permissions)
├── server/                # CommonJS backend modules
│   ├── core/              # security, paths, scan, tree-cache, fs-atomic, platform, desktop-ipc
│   ├── libraries/         # multi-library registry (config-only removal) and routes
│   ├── media/             # HTTP Range media streaming and /transcoded/* delivery
│   ├── progress/          # atomic persistence, .bak/.bak.1 recovery, scoped libId\0rel keys
│   ├── transcode/         # reactive FFmpeg fallback queue and progressive streaming
│   ├── subtitles/         # Whisper pipeline, VTT/SRT, editor, translation, workspace
│   ├── tutor/             # streaming SSE chat, tool-calling agent loop, context builder
│   ├── services/          # anti-SSRF web search, document extractors, pluggable OCR
│   ├── ai/                # config/sanitization, skills (Caveman/RTK/Headroom/ADHD), study prompts
│   └── system/            # status, idle auto-shutdown, logs, Linux .desktop shortcuts
├── public/                # zero-build vanilla JS/CSS SPA (index.html, app.js, scope.js, js/)
├── tools/                 # CLI helpers (check-syntax.js, clean-audio.js)
├── test/                  # automated test suite (node:test)
└── docs/                  # technical docs (en + pt-br)
```

---

## Documentation

| Topic | English | Português |
| :--- | :--- | :--- |
| Full Architecture & API | [DOCUMENTATION.md](docs/DOCUMENTATION.md) | [DOCUMENTACAO.md](docs/pt-br/DOCUMENTACAO.md) |
| Self-Hosting Guide | [SELF-HOSTING.md](docs/SELF-HOSTING.md) | [SELF-HOSTING.md](docs/pt-br/SELF-HOSTING.md) |
| Subtitles Pipeline & Editor | [SUBTITLES.md](docs/SUBTITLES.md) | [SUBTITLES.md](docs/pt-br/SUBTITLES.md) |
| Offline Whisper Setup | [whisper.md](docs/whisper.md) | [whisper.md](docs/pt-br/whisper.md) |
| Validation Checklist | [VALIDATION.md](docs/VALIDATION.md) | [VALIDACAO.md](docs/pt-br/VALIDACAO.md) |
| Design Decisions | [DESIGN-DECISIONS.md](docs/DESIGN-DECISIONS.md) | — |
| Security Review Notes | [SECURITY-REVIEW.md](docs/SECURITY-REVIEW.md) | — |

---

## Development & Packaging

```bash
npm run check          # multiplatform node --check across all backend/SPA JS files
npm test               # run automated test suite (node:test)
npm run dist           # build Linux AppImage (dist/LocalPlayer.AppImage)
npm run dist:win       # build Windows portable exe (dist/LocalPlayer-*-Windows.exe)
npm run dist:win:setup # build Windows NSIS installer
```

- Set `LP_TEST_NETWORK=1` to include the opt-in YouTube network test.
- Linux desktop menu shortcuts (optional): `npm run shortcut:install` / `npm run shortcut:remove` (or via **Settings → General**).
- Read [AGENTS.md](AGENTS.md) for repository invariants, sensitive paths, and contribution workflow.

---

## License

No `LICENSE` file is currently defined in this repository. All rights reserved by the repository author until a license is added.
