# Guia de Auto-Hospedagem (Self-Hosting)

Este guia mostra como rodar o **Local Player** de forma contínua em um servidor próprio, homelab, mini-PC ou TV Box (Linux), com acesso seguro em rede, persistência e inicialização automática.

> **Idioma**: [English](../SELF-HOSTING.md) · **Português**

---

## Antes de expor na rede

Entenda o modelo de confiança antes de definir `HOST=0.0.0.0`:

1. **Loopback por padrão**: sem `HOST`, o Local Player escuta apenas em `127.0.0.1:4173`.
2. **Allowlist de `Host` (anti-DNS-rebinding)**: requisições com nome de domínio no cabeçalho `Host` são bloqueadas (`403 Host não autorizado`), exceto `localhost`, IPs literais, o `HOST` configurado (exceto `0.0.0.0`/`::`) ou domínios listados em `LP_ALLOWED_HOSTS`.
3. **Rotas administrativas / custosas**: configuração, logs, bibliotecas, edição/geração/tradução de legendas, Tutor IA, quizzes/flashcards e busca de vídeos exigem socket real de loopback (`127.0.0.1` / `::1`) **ou** `LP_REMOTE_ADMIN=1` com `LP_ADMIN_TOKEN` válido (`Authorization: Bearer <token>` ou `x-admin-token`).
4. **Atenção ao proxy reverso**: `isLocalRequest` verifica `req.socket.remoteAddress` e ignora `X-Forwarded-For`. Se Nginx ou Caddy rodarem **na mesma máquina** fazendo proxy para `http://127.0.0.1:4173`, **toda requisição remota chega como `127.0.0.1` e é tratada como admin local.**

> **Regra prática**: **não** exponha a porta `4173` diretamente na internet. Prefira uma VPN privada (Tailscale / WireGuard), ou configure autenticação no próprio proxy reverso (Authelia, Basic Auth, SSO ou mTLS).

---

## Pré-requisitos

- **SO**: servidor Linux (Debian/Ubuntu, Fedora, Arch etc.)
- **Node.js**: 20+
- **Opcionais**:
  - `ffmpeg` e `ffprobe` para transcoding de fallback reativo e extração de áudio de legendas
  - binário `whisper.cpp` + modelo(s) ggml para transcrição offline (veja [whisper.md](whisper.md))

---

## 1. Criar usuário dedicado e diretórios

```bash
sudo useradd --system --home /opt/local-player --shell /usr/sbin/nologin localplayer
sudo mkdir -p /opt/local-player /var/lib/local-player/data /srv/media/courses
```

Clone o repositório e instale as dependências de forma reproduzível:

```bash
sudo git clone https://github.com/IPauloGermano/local-player.git /opt/local-player
sudo chown -R localplayer:localplayer /opt/local-player /var/lib/local-player
cd /opt/local-player
sudo -u localplayer npm ci
```

Mantenha `/srv/media/courses` legível pelo usuário `localplayer`. Conceda permissão de escrita nas pastas de cursos apenas se quiser gravar os arquivos `.courseplayer/subtitles/*.vtt` junto aos cursos (sem escrita, o app usa `LP_DATA_DIR/subtitles/` como espelho).

---

## 2. Configurar variáveis de ambiente

Crie `/etc/local-player.env` com permissão restrita para proteger segredos (como `LP_ADMIN_TOKEN`):

```bash
sudo tee /etc/local-player.env > /dev/null <<'EOF'
# Rede
HOST=127.0.0.1
PORT=4173
# Hostnames extras (separados por vírgula) aceitos ao usar domínio / proxy reverso:
LP_ALLOWED_HOSTS=player.example.internal

# Comportamento de servidor (essencial em servidores headless / TV Box)
LP_NO_BROWSER=1
LP_IDLE_TIMEOUT_MINUTES=0

# Diretórios persistentes (separados do código do app)
LP_ROOT_DIR=/srv/media/courses
LP_DATA_DIR=/var/lib/local-player/data

# Opcional: admin remoto quando HOST=0.0.0.0 (clientes fora do loopback)
# Gere um token forte: openssl rand -hex 32
# LP_REMOTE_ADMIN=1
# LP_ADMIN_TOKEN=troque-por-um-token-aleatorio-forte

# Opcional: mídia e IA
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

Configurações críticas para servidor:

- `LP_IDLE_TIMEOUT_MINUTES=0`: desativa o desligamento automático por inatividade (padrão: 30 minutos).
- `LP_NO_BROWSER=1`: evita tentar abrir `xdg-open` na inicialização.
- `LP_DATA_DIR` / `LP_ROOT_DIR`: separa os dados de runtime (`progress.json`, `libraries.json`, `ai-config.json`, `subtitles/`, `transcoded/`) do código para que atualizações nunca sobrescrevam seus dados.

---

## 3. Executar como serviço `systemd`

Crie `/etc/systemd/system/local-player.service`:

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

Ative e inicie o serviço:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now local-player
sudo systemctl status local-player
sudo journalctl -u local-player -f
```

Teste localmente:

```bash
curl -fsS http://127.0.0.1:4173/api/system/status
```

---

## 4. Opções de acesso

### Opção A — VPN privada (Recomendado: Tailscale / WireGuard)

Mantenha `HOST=127.0.0.1` (ou faça bind apenas no IP da interface da VPN/LAN em vez de `0.0.0.0`) ou publique via Tailscale Serve:

```bash
tailscale serve https / http://127.0.0.1:4173
```

Adicione seu hostname MagicDNS em `LP_ALLOWED_HOSTS` no `/etc/local-player.env` e reinicie o serviço.

> Como o `tailscale serve` encaminha a conexão a partir de `127.0.0.1`, restrinja o acesso usando ACLs do Tailscale para permitir apenas seus próprios dispositivos.

### Opção B — LAN direta (Wi-Fi doméstico / TV Box)

Para acessar direto de celulares ou TV Box na rede local:

1. Defina `HOST=0.0.0.0` em `/etc/local-player.env`.
2. Libere a porta TCP `4173` **apenas** para a sub-rede local no firewall (ex.: `ufw allow from 192.168.1.0/24 to any port 4173 proto tcp`).
3. Acesse `http://<ip-do-servidor>:4173`. IPs literais no cabeçalho `Host` são aceitos automaticamente.
4. Por segurança, deixe `LP_REMOTE_ADMIN` desativado (padrão): dispositivos na LAN reproduzem mídia, navegam na árvore/legendas e sincronizam progresso (`POST /api/progress`), enquanto configuração, logs, bibliotecas, edição/geração de legendas, Tutor IA e rotas de estudo ficam restritos a `127.0.0.1` (salvo se você habilitar `LP_REMOTE_ADMIN=1` + `LP_ADMIN_TOKEN`).

### Opção C — Proxy reverso com HTTPS (Nginx / Caddy)

Configure sempre autenticação no proxy, porque proxies na mesma máquina chegam a partir de `127.0.0.1`.

#### Caddy

```caddyfile
player.example.internal {
    basic_auth {
        # Gere o hash com: caddy hash-password
        voce $2a$14$SUBSTITUA_PELO_HASH
    }

    reverse_proxy 127.0.0.1:4173 {
        # Desativa buffer para streaming SSE do Tutor IA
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

        # Necessário para SSE fluido (Tutor IA) e streaming de vídeo
        proxy_buffering off;
        proxy_read_timeout 300s;
    }
}
```

Adicione `LP_ALLOWED_HOSTS=player.example.internal` em `/etc/local-player.env` e reinicie o serviço.

---

## 5. Backup e atualização

### O que fazer backup

Faça backup de `/var/lib/local-player/data/`:

- `progress.json` (e os backups `.bak` / `.bak.1`)
- `libraries.json`
- `system-config.json`
- `ai-config.json` *(contém chaves de API de IA — armazene de forma segura/criptografada)*
- `subtitles/` (legendas brutas, processadas, editadas e traduzidas)

*(Pode ignorar `transcoded/` e `tree-cache-*.json`, pois ambos são regenerados automaticamente.)*

### Atualizar o Local Player

```bash
cd /opt/local-player
sudo -u localplayer git pull --ff-only
sudo -u localplayer npm ci
sudo -u localplayer npm run check
sudo systemctl restart local-player
```

---

## Solução de problemas

| Sintoma | Causa e correção |
| :--- | :--- |
| `403 Host não autorizado` | Adicione o hostname exato (sem protocolo/porta) em `LP_ALLOWED_HOSTS` e reinicie. |
| `403 Origem não autorizada (CSRF)` | Garanta que o proxy encaminhe o cabeçalho `Host` original (`proxy_set_header Host $host;`). |
| `403 Acesso administrativo restrito...` | Esperado para rotas admin/IA/mutação de legendas fora de loopback. Use túnel SSH/`127.0.0.1` ou configure `LP_REMOTE_ADMIN=1` + `LP_ADMIN_TOKEN`. |
| Servidor encerra após 30 minutos | Defina `LP_IDLE_TIMEOUT_MINUTES=0` em `/etc/local-player.env` e reinicie. |
| Resposta do Tutor IA chega toda de uma vez | Desative o buffering no proxy (`proxy_buffering off;` no Nginx ou `flush_interval -1` no Caddy). |
| HD externo / biblioteca aparece indisponível | Garanta que a montagem está ativa antes do `local-player` subir e que o usuário `localplayer` tem leitura em `/srv/media/courses`. |
