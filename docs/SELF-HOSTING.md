# Self-Hosting Guide

This guide explains how to run **Local Player** continuously on your own server, homelab, mini-PC, or TV Box (Linux), with safe network access, persistence, and automatic startup.

> **Language**: **English** · [Português](pt-br/SELF-HOSTING.md)

---

## Before You Expose It to a Network

Understand the built-in trust model before setting `HOST=0.0.0.0`:

1. **Loopback by default**: without `HOST`, Local Player listens only on `127.0.0.1:4173`.
2. **Host allowlist (anti-DNS-rebinding)**: requests with a domain name in the `Host` header are rejected (`403 Host não autorizado`) unless the hostname is `localhost`, a literal IP, the configured `HOST` (except `0.0.0.0`/`::`), or listed in `LP_ALLOWED_HOSTS`.
3. **Admin / costly routes**: configuration, logs, library management, subtitle edits/generation/translation, AI Tutor, quizzes/flashcards, and video search require either a real loopback socket (`127.0.0.1` / `::1`) **or** `LP_REMOTE_ADMIN=1` with a valid `LP_ADMIN_TOKEN` (`Authorization: Bearer <token>` or `x-admin-token`).
4. **Reverse-proxy caveat**: `isLocalRequest` checks `req.socket.remoteAddress` and ignores `X-Forwarded-For`. If Nginx or Caddy runs **on the same host** and proxies to `http://127.0.0.1:4173`, **every proxied remote request arrives from `127.0.0.1` and is treated as local admin.**

> **Rule of thumb**: do **not** expose port `4173` directly to the public internet. Prefer a private VPN (Tailscale / WireGuard), or place authentication (Authelia, HTTP Basic Auth, SSO, or mTLS) in front of the app at your reverse proxy.

---

## Prerequisites

- **OS**: Linux server (Debian/Ubuntu, Fedora, Arch, etc.)
- **Node.js**: 20+
- **Optional**:
  - `ffmpeg` and `ffprobe` for reactive fallback transcoding and subtitle audio extraction
  - `whisper.cpp` binary + ggml model(s) for offline subtitle transcription (see [whisper.md](whisper.md))

---

## 1. Create a Dedicated User & Directories

```bash
sudo useradd --system --home /opt/local-player --shell /usr/sbin/nologin localplayer
sudo mkdir -p /opt/local-player /var/lib/local-player/data /srv/media/courses
```

Clone the repository and install dependencies reproducibly:

```bash
sudo git clone https://github.com/IPauloGermano/local-player.git /opt/local-player
sudo chown -R localplayer:localplayer /opt/local-player /var/lib/local-player
cd /opt/local-player
sudo -u localplayer npm ci
```

Keep `/srv/media/courses` readable by `localplayer`. Grant write access to course folders only if you want Local Player to store canonical `.courseplayer/subtitles/*.vtt` files alongside courses (otherwise it falls back to `LP_DATA_DIR/subtitles/`).

---

## 2. Configure Environment Variables

Create `/etc/local-player.env` and restrict permissions so secrets (`LP_ADMIN_TOKEN`) are not world-readable:

```bash
sudo tee /etc/local-player.env > /dev/null <<'EOF'
# Network
HOST=127.0.0.1
PORT=4173
# Comma-separated hostnames accepted when using a domain / reverse proxy:
LP_ALLOWED_HOSTS=player.example.internal

# Server behavior (important on headless servers / TV Boxes)
LP_NO_BROWSER=1
LP_IDLE_TIMEOUT_MINUTES=0

# Persistent paths (kept separate from the app code)
LP_ROOT_DIR=/srv/media/courses
LP_DATA_DIR=/var/lib/local-player/data

# Optional: remote admin auth when HOST=0.0.0.0 (non-loopback clients)
# Generate a strong token: openssl rand -hex 32
# LP_REMOTE_ADMIN=1
# LP_ADMIN_TOKEN=replace-with-strong-random-token

# Optional: media & AI tools
# FFMPEG_BIN=/usr/bin/ffmpeg
# FFPROBE_BIN=/usr/bin/ffprobe
# WHISPER_BIN=/opt/whisper/whisper-cli
# WHISPER_MODEL_DIR=/var/lib/local-player/models
# MAX_CONCURRENT_AI_JOBS=1
# MAX_CONCURRENT_TRANSCODES=1
# MAX_CONCURRENT_TRANSCRIPTIONS=1
# BACKGROUND_SUBTITLE_GENERATION=false
EOF

sudo chmod 600 /etc/local-player.env
sudo chown root:root /etc/local-player.env
```

Key server settings:

- `LP_IDLE_TIMEOUT_MINUTES=0`: disables the default 30-minute idle auto-shutdown.
- `LP_NO_BROWSER=1`: prevents attempting to launch `xdg-open` on boot.
- `LP_DATA_DIR` / `LP_ROOT_DIR`: keeps runtime state (`progress.json`, `libraries.json`, `ai-config.json`, `subtitles/`, `transcoded/`) separate from the code so updates never overwrite your data.

---

## 3. Run as a `systemd` Service

Create `/etc/systemd/system/local-player.service`:

```ini
[Unit]
Description=Local Player Media Server
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=localplayer
Group=localplayer
WorkingDirectory=/opt/local-player
EnvironmentFile=/etc/local-player.env
ExecStart=/usr/bin/node /opt/local-player/server.js
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

Enable and start it:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now local-player
sudo systemctl status local-player
sudo journalctl -u local-player -f
```

Verify locally:

```bash
curl -fsS http://127.0.0.1:4173/api/system/status
```

---

## 4. Access Options

### Option A — Private VPN (Recommended: Tailscale / WireGuard)

Keep `HOST=127.0.0.1` or bind only to your LAN/VPN interface IP (instead of `0.0.0.0`), or serve through Tailscale Serve:

```bash
tailscale serve https / http://127.0.0.1:4173
```

Add your MagicDNS hostname to `LP_ALLOWED_HOSTS` in `/etc/local-player.env` and restart `local-player`.

> Because `tailscale serve` proxies from `127.0.0.1`, restrict access using Tailscale ACLs so only your own devices can reach the service.

### Option B — Direct LAN (Home Wi-Fi / TV Box)

If you want phones or a TV Box on your home network to connect directly:

1. Set `HOST=0.0.0.0` in `/etc/local-player.env`.
2. Open TCP port `4173` **only** for your local subnet in your firewall (e.g., `ufw allow from 192.168.1.0/24 to any port 4173 proto tcp`).
3. Browse to `http://<server-lan-ip>:4173`. Literal IP `Host` headers are accepted automatically.
4. For security, leave `LP_REMOTE_ADMIN` unset (default): LAN devices can stream media, view trees/subtitles, and sync playback progress (`POST /api/progress`), while config, logs, library changes, subtitle edits/generation, AI Tutor, and study endpoints stay restricted to `127.0.0.1` unless you explicitly enable `LP_REMOTE_ADMIN=1` + `LP_ADMIN_TOKEN`.

### Option C — Reverse Proxy with HTTPS (Nginx / Caddy)

Always configure proxy-level authentication because same-host proxies arrive from `127.0.0.1`.

#### Caddy

```caddyfile
player.example.internal {
    basic_auth {
        # Generate hash with: caddy hash-password
        you $2a$14$REPLACE_WITH_HASH
    }

    reverse_proxy 127.0.0.1:4173 {
        # Disable buffering for AI Tutor SSE streams
        flush_interval -1
    }
}
```

#### Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name player.example.internal;

    ssl_certificate     /etc/letsencrypt/live/player.example.internal/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/player.example.internal/privkey.pem;

    auth_basic           "Local Player";
    auth_basic_user_file /etc/nginx/.htpasswd_localplayer;

    location / {
        proxy_pass http://127.0.0.1:4173;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header Connection "";

        # Required for smooth SSE streaming (AI Tutor) and large video responses
        proxy_buffering off;
        proxy_read_timeout 300s;
    }
}
```

Remember to set `LP_ALLOWED_HOSTS=player.example.internal` in `/etc/local-player.env` and restart `local-player`.

---

## 5. Backups & Updates

### What to back up

Back up `/var/lib/local-player/data/`:

- `progress.json` (plus `.bak` and `.bak.1`)
- `libraries.json`
- `system-config.json`
- `ai-config.json` *(contains AI provider API keys — encrypt or store securely)*
- `subtitles/` (raw, processed, edited, translated subtitles)

*(You can safely exclude `transcoded/` and `tree-cache-*.json`; both are regenerated automatically.)*

### Updating Local Player

```bash
cd /opt/local-player
sudo -u localplayer git pull --ff-only
sudo -u localplayer npm ci
sudo -u localplayer npm run check
sudo systemctl restart local-player
```

---

## Troubleshooting

| Symptom | Cause & Fix |
| :--- | :--- |
| `403 Host não autorizado` | Add the exact hostname used in the browser to `LP_ALLOWED_HOSTS` (without scheme/port) and restart. |
| `403 Origem não autorizada (CSRF)` | Ensure your reverse proxy forwards the original `Host` header (`proxy_set_header Host $host;`). |
| `403 Acesso administrativo restrito...` | Expected for non-loopback admin/AI/subtitle-mutation requests. Access via `127.0.0.1`/SSH tunnel or configure `LP_REMOTE_ADMIN=1` + `LP_ADMIN_TOKEN`. |
| Server exits after 30 minutes | Set `LP_IDLE_TIMEOUT_MINUTES=0` in `/etc/local-player.env` and restart. |
| AI Tutor response appears all at once | Disable proxy buffering (`proxy_buffering off;` in Nginx or `flush_interval -1` in Caddy). |
| External drive / library shows unavailable | Verify the mount is ready before `local-player` starts and `localplayer` has read permissions on `/srv/media/courses`. |
