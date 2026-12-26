<div align="center">

<img src="assets/icon.svg" alt="Logo do Local Player" width="88" height="88" />

# Local Player

**Player local/offline para cursos, módulos e bibliotecas de vídeo — zero telemetria, sem build step.**

[![CI](https://github.com/IPauloGermano/local-player/actions/workflows/ci.yml/badge.svg)](https://github.com/IPauloGermano/local-player/actions/workflows/ci.yml)
[![Última Release](https://img.shields.io/github/v/release/IPauloGermano/local-player)](https://github.com/IPauloGermano/local-player/releases/latest)
[![Node >=20](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](package.json)
[![Plataformas](https://img.shields.io/badge/platform-Linux%20%7C%20Windows-0078D4)](#início-rápido)

[English](README.md) · **Português**

<br />

<img src="docs/images/home.png" alt="Tela inicial do Local Player com continuar assistindo, progresso geral e cards de cursos" width="900" />

</div>

---

## Por que o Local Player?

Players comuns perdem seu progresso entre pastas, e plataformas em nuvem dependem de internet. O **Local Player** transforma qualquer pasta local, HD externo, pendrive ou cartão SD em uma biblioteca de estudos privada e organizada — servida direto do disco com **Node.js + Express** e SPA em JS puro (**sem build step**), empacotada como app desktop para **Linux (AppImage)** e **Windows (portátil / NSIS)**.

- **Boot instantâneo e armazenamento local**: cache de árvore persistente por biblioteca (`data/tree-cache-<libId>.json`), gravação atômica de progresso com backups rotativos e zero telemetria.
- **Feito para cursos e estudo**: tópicos hierárquicos, sidebar só com aulas (materiais de apoio ficam em *Materiais da aula*), retomada automática, auto-conclusão (>95%) e busca sem distinção de acentos.
- **Reprodução resiliente**: streaming direto via HTTP Range para codecs nativos, fallback reativo sob demanda com **FFmpeg** apenas se o `<video>` falhar, **áudio boost até 300%** com normalizador de voz e limiter anti-clipping, velocidade (0.5×–2×), modo teatro e atalhos configuráveis.
- **IA e estudo offline opcionais**: transcrição local com **whisper.cpp** (fila P0–P3), editor e tradução de legendas por LLM, **Tutor IA** via streaming SSE com extração paginada de documentos/OCR e busca web segura, além de quizzes e flashcards 3D.
- **Seguro por padrão**: escuta em `127.0.0.1`, proteção anti-CSRF e anti-DNS-rebinding, contenção canônica de paths e symlinks, anti-SSRF com DNS pinning e chaves de API mascaradas apenas no servidor.

<details>
<summary><strong>Mais capturas de tela</strong></summary>

<br />

| Player com legendas | Interface mobile |
| :---: | :---: |
| <img src="docs/images/player.png" alt="Player de vídeo com controles customizados e legendas" width="520" /> | <img src="docs/images/home-mobile.png" alt="Tela inicial responsiva no celular" width="240" /> |

</details>

---

## Início rápido

| Opção | Melhor para | Como executar |
| :--- | :--- | :--- |
| **Linux AppImage** | Desktop sem instalar Node | Baixe `LocalPlayer.AppImage` em [Releases](https://github.com/IPauloGermano/local-player/releases/latest), `chmod +x` e execute |
| **Windows Portátil** | Desktop / pendrive sem setup | Baixe `LocalPlayer-*-Windows.exe` em [Releases](https://github.com/IPauloGermano/local-player/releases/latest) e execute |
| **Web (código-fonte)** | Navegador, LAN / TVBox, dev | `npm ci` → `npm start` (`http://127.0.0.1:4173`) |
| **Electron Desktop (dev)** | Janela nativa pelo código | `npm ci` → `npm run start:desktop` |
| **Linux em background** | Sem janela de terminal aberta | `./local-player.sh` (`./stop.sh` para encerrar) |

### Requisitos (rodando pelo código)

- **Sistema Operacional**: Linux ou Windows
- **Node.js**: 20+
- **Navegador**: Firefox, Chrome, Chromium, Brave ou Edge
- **FFmpeg / FFprobe** *(opcionais)*: transcoding de fallback e extração de áudio para legendas
- **whisper.cpp** *(opcional)*: transcrição local offline (veja [Guia do Whisper](docs/pt-br/whisper.md))

### Instalação pelo código

Coloque a pasta do app dentro do diretório pai da biblioteca padrão (a raiz é derivada dinamicamente, nunca hardcoded):

```text
Minha Biblioteca/
├── Programação (TP)/        ← tópico (termina em (TP) ou contém arquivo .topic)
│   └── Curso de Node.js/    ← curso
│       ├── 01 - Intro.mp4   ← aula (sidebar)
│       └── slides.pdf       ← material de apoio ("Materiais da aula")
├── Curso de Design/
└── _LocalPlayer/            ← pasta do app (nome livre)
```

```bash
npm ci                       # instalação reproduzível via package-lock.json
# Dica: em drives externos FAT/exFAT use: npm install --no-bin-links
npm start                    # sobe em http://127.0.0.1:4173
```

> **Modelos Whisper offline**: coloque os arquivos ggml (ex.: `ggml-small.bin`) em uma pasta `models/` ao lado do AppImage / `.exe` (ou configure `WHISPER_MODEL_DIR`). Binários e modelos pesados nunca são commitados no repositório.

---

## Configuração

Todas as variáveis de ambiente são opcionais:

| Variável | Padrão | Uso |
| :--- | :--- | :--- |
| `PORT` | `4173` | Porta do servidor HTTP |
| `HOST` | `127.0.0.1` | Endereço de escuta (`0.0.0.0` habilita LAN; veja [Segurança](#segurança)) |
| `LP_REMOTE_ADMIN` | *(inativo)* | `1` permite rotas administrativas remotas quando autenticado |
| `LP_ADMIN_TOKEN` | *(inativo)* | Token Bearer / `x-admin-token` exigido quando `LP_REMOTE_ADMIN=1` |
| `LP_ALLOWED_HOSTS` | *(inativo)* | Hostnames extras (separados por vírgula) aceitos na checagem anti-DNS-rebinding |
| `LP_DATA_DIR` | `data/` | Redireciona o diretório de runtime (sandboxes de teste) |
| `LP_NO_BROWSER` | *(inativo)* | `1` impede abertura automática do navegador no boot |
| `LP_IDLE_TIMEOUT_MINUTES` | `30` | Desligamento automático por inatividade (`0` desativa) |
| `FFMPEG_BIN` / `FFPROBE_BIN` | `PATH` | Caminho customizado dos binários FFmpeg / FFprobe |
| `WHISPER_BIN` / `WHISPER_MODEL_DIR` | `bin/` / `models/` | Binário e pasta de modelos do Whisper |
| `MAX_CONCURRENT_AI_JOBS` | `1` | Semáforo compartilhado de jobs pesados (transcode + Whisper) |

Consulte [docs/pt-br/DOCUMENTACAO.md](docs/pt-br/DOCUMENTACAO.md) para a referência completa de variáveis e comportamento.

<details>
<summary><strong>Atalhos de teclado padrão</strong> (configuráveis em Configurações → Atalhos)</summary>

| Tecla | Ação |
| :--- | :--- |
| `Espaço` | Reproduzir / Pausar |
| `←` / `→` | Retroceder / Avançar 5s |
| `J` / `L` | Retroceder / Avançar 10s |
| `N` / `P` | Próxima aula / Aula anterior |
| `M` | Ativar / Desativar mudo |
| `,` / `.` | Diminuir / Aumentar velocidade |
| `F` / `T` | Tela cheia / Modo teatro |
| `/` / `H` | Focar busca / Ir para a Home |

</details>

---

## Segurança

- **Loopback por padrão**: escuta em `127.0.0.1`. Ao expor na LAN (`HOST=0.0.0.0`), operações sensíveis ou custosas (configuração, logs, bibliotecas, edição/geração/tradução de legendas, Tutor IA, quiz/flashcards e busca de vídeos) exigem `LP_REMOTE_ADMIN=1` e `LP_ADMIN_TOKEN` válido (`crypto.timingSafeEqual`).
- **Anti-CSRF e anti-DNS-rebinding**: valida `Host`, `Sec-Fetch-Site`, `Origin` e `Referer` contra loopback, IPs literais, `HOST` configurado ou `LP_ALLOWED_HOSTS`.
- **Contenção de filesystem**: checagem canônica + resolução de symlinks/junctions (`realpath` no arquivo e no ancestral existente mais próximo) impedem escape das bibliotecas autorizadas e protegem `APP_DIR` / `DATA_DIR` externo.
- **Isolamento de materiais ativos**: `.html`, `.svg`, `.xml`, `.js`, `.json` etc. são servidos com `Content-Disposition: attachment` e `X-Content-Type-Options: nosniff`.
- **Anti-SSRF e sigilo de credenciais**: pesquisa web bloqueia faixas privadas, loopback, link-local, CGNAT, 6to4 e IPv4-mapped IPv6 com DNS pinning e checagem manual de redirects; endpoints LLM/OCR usam `redirect: "manual"` e bloqueiam metadata/link-local; API keys ficam apenas no servidor.
- **Subprocessos sem shell**: FFmpeg, FFprobe, Whisper, Tesseract e `pdftoppm` são executados exclusivamente com array de argumentos (sem `shell: true`).

---

## Estrutura do projeto

```text
local-player/
├── server.js              # Entrada HTTP, middlewares de segurança, ciclo de vida e uncaughtException
├── electron-main.js       # Shell desktop Electron (contextIsolation e permissões restritas)
├── server/                # Módulos CommonJS do backend
│   ├── core/              # security, paths, scan, tree-cache, fs-atomic, platform, desktop-ipc
│   ├── libraries/         # registry multi-biblioteca (remoção config-only) e rotas
│   ├── media/             # streaming HTTP Range e entrega de /transcoded/*
│   ├── progress/          # persistência atômica, backups .bak/.bak.1 e chaves libId\0rel
│   ├── transcode/         # fila reativa de fallback FFmpeg e stream progressivo
│   ├── subtitles/         # pipeline Whisper, VTT/SRT, editor, tradução e workspace
│   ├── tutor/             # chat SSE streaming, agent loop com tool calling e contexto
│   ├── services/          # web search anti-SSRF, extratores de documentos e OCR plugável
│   ├── ai/                # config/sanitização, skills (Caveman/RTK/Headroom/ADHD) e estudo
│   └── system/            # status, auto-shutdown por ociosidade, logs e atalhos .desktop
├── public/                # SPA vanilla JS/CSS sem build step (index.html, app.js, scope.js, js/)
├── tools/                 # scripts auxiliares (check-syntax.js, clean-audio.js)
├── test/                  # suíte de testes automatizados (node:test)
└── docs/                  # documentação técnica (en + pt-br)
```

---

## Documentação

| Assunto | Português | English |
| :--- | :--- | :--- |
| Arquitetura e API completas | [DOCUMENTACAO.md](docs/pt-br/DOCUMENTACAO.md) | [DOCUMENTATION.md](docs/DOCUMENTATION.md) |
| Guia de auto-hospedagem | [SELF-HOSTING.md](docs/pt-br/SELF-HOSTING.md) | [SELF-HOSTING.md](docs/SELF-HOSTING.md) |
| Pipeline e editor de legendas | [SUBTITLES.md](docs/pt-br/SUBTITLES.md) | [SUBTITLES.md](docs/SUBTITLES.md) |
| Whisper offline | [whisper.md](docs/pt-br/whisper.md) | [whisper.md](docs/whisper.md) |
| Checklist de validação | [VALIDACAO.md](docs/pt-br/VALIDACAO.md) | [VALIDATION.md](docs/VALIDATION.md) |
| Decisões de design | — | [DESIGN-DECISIONS.md](docs/DESIGN-DECISIONS.md) |
| Notas de revisão de segurança | — | [SECURITY-REVIEW.md](docs/SECURITY-REVIEW.md) |

---

## Desenvolvimento e empacotamento

```bash
npm run check          # node --check multiplataforma em todos os arquivos JS do backend e SPA
npm test               # executa a suíte de testes (node:test)
npm run dist           # gera AppImage Linux (dist/LocalPlayer.AppImage)
npm run dist:win       # gera executável portátil Windows (dist/LocalPlayer-*-Windows.exe)
npm run dist:win:setup # gera instalador NSIS Windows
```

- Defina `LP_TEST_NETWORK=1` para incluir o teste opcional de rede (YouTube).
- Atalhos opcionais no Linux: `npm run shortcut:install` / `npm run shortcut:remove` (ou via **Configurações → Geral**).
- Consulte [AGENTS.md](AGENTS.md) para invariantes do repositório, caminhos sensíveis e fluxo de contribuição.

---

## Licença

Este repositório ainda não possui um arquivo `LICENSE`. Todos os direitos são reservados ao autor até que uma licença seja definida.
