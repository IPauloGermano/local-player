// Servidor local do "Local Player": escaneia o conteúdo de mídia em disco
// (cursos, treinamentos, bibliotecas de vídeo etc.), expõe uma API de árvore
// de conteúdo, serve os vídeos/materiais com suporte a range requests
// (necessário para o <video>) e persiste o progresso do usuário.
// Os formatos compatíveis com o navegador são servidos no formato original,
// direto do disco via HTTP Range; transcodificação via FFmpeg ocorre apenas
// como fallback reativo sob demanda quando o <video> falha ao reproduzir.

const express = require("express");
const path = require("path");
const state = require("./server/state");
const core = require("./server/index.js");

const app = express();

// Headers de segurança baseline em TODA resposta (JSON/erros/HTML/arquivos):
// nosniff evita MIME-sniffing (material não pode ser renderizado como outro
// tipo); Referrer-Policy evita vazar paths/nomes de cursos no Referer ao abrir
// links externos; X-Frame-Options impede a UI de ser embutida num iframe de
// outro site (clickjacking).
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Referrer-Policy", "no-referrer");
  res.set("X-Frame-Options", "DENY");
  next();
});

// Anti DNS rebinding em TODA requisição (inclusive GET): um domínio externo
// resolvendo para 127.0.0.1 é same-origin para o navegador e poderia LER a
// árvore, o progresso e os arquivos de mídia. Roda antes do monitor de
// atividade para que requisições rejeitadas não contem como uso.
app.use((req, res, next) => {
  if (!core.isAllowedHostHeader(req.headers.host)) {
    return res.status(403).json({ error: "Host não autorizado." });
  }
  next();
});

// Monitoramento de atividade para economia de energia e desligamento automático por inatividade
app.use((req, res, next) => {
  if (
    req.path !== "/api/system/idle" &&
    req.path !== "/api/system/status" &&
    req.path !== "/api/logs"
  ) {
    core.recordActivity();
  }
  next();
});

app.use(express.json({ limit: "100kb" }));

// Proteção anti-CSRF global para todas as rotas mutantes (POST, PUT, PATCH, DELETE).
// Bloqueia requisições cross-site (Sec-Fetch-Site: cross-site) e Origins/Referers divergentes do Host.
app.use((req, res, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    const csrf = core.verifyCsrfAndSafeOrigin(req);
    if (!csrf.ok) {
      return res.status(csrf.status).json({ error: csrf.error });
    }
  }
  next();
});

// Registro de rotas desacopladas por submódulo
core.registerLibraryRoutes(app);
core.registerProgressRoutes(app);
core.registerMediaRoutes(app);
core.registerSystemRoutes(app);
core.registerAiRoutes(app);
core.registerTutorRoutes(app);
core.registerSubtitleRoutes(app);

const { SPA_CSP_HEADER, createIndexHtmlRenderer } = require("./server/core/static-version");
const PUBLIC_DIR = path.join(__dirname, "public");
const PKG_VERSION = require("./package.json").version || "0";
const renderVersionedIndex = createIndexHtmlRenderer(PUBLIC_DIR, PKG_VERSION);

function sendSpaIndex(res, next) {
  try {
    const html = renderVersionedIndex();
    res
      .set("Cache-Control", "no-cache")
      .set("X-Content-Type-Options", "nosniff")
      .set("Content-Security-Policy", SPA_CSP_HEADER)
      .type("html")
      .send(html);
  } catch (err) {
    next(err);
  }
}

// Intercept de GET / ANTES do express.static(public). Quando o estado real do
// sistema não está pronto (biblioteca/dispositivo/aplicação indisponível),
// serve a página de indisponibilidade em vez de deixar o Express cair no
// finalhandler com "Cannot GET /".
app.get("/", async (req, res, next) => {
  const st = await core.getSystemStatus().catch(() => null);
  if (!st || st.ready || st.spa === "available") return sendSpaIndex(res, next);
  console.error(`[APP] servindo página de indisponibilidade (reason=${st.reason || "?"}, code=${st.code || "-"})`);
  res
    .status(503)
    .set("Cache-Control", "no-store")
    .set("X-Content-Type-Options", "nosniff")
    .type("html")
    .send(core.UNAVAILABLE_HTML);
});

app.get("/index.html", (req, res, next) => sendSpaIndex(res, next));

app.use(
  express.static(PUBLIC_DIR, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith(".webmanifest")) {
        res.set("Content-Type", "application/manifest+json; charset=utf-8");
      }
      // CSP só na SPA (assets próprios, sem recursos externos; inline styles
      // vêm de atributos style gerados pelo app). Não é aplicado à página de
      // indisponibilidade (servida de memória com script inline próprio).
      res.set("Content-Security-Policy", SPA_CSP_HEADER);
    },
  }),
);

// Erros de Promise não tratados apenas são registrados para não derrubar o servidor.
process.on("unhandledRejection", (err) => {
  console.error("unhandledRejection:", err);
});

// Exceções síncronas não tratadas deixam o estado do processo indeterminado:
// registra o erro e dispara encerramento seguro (exit code 1) com proteção
// contra reentrância e timeout curto para não deixar o processo pendurado.
const UNCAUGHT_EXCEPTION_EXIT_TIMEOUT_MS = 3000;
let handlingUncaughtException = false;

function handleUncaughtException(err) {
  if (handlingUncaughtException) {
    try {
      console.error("uncaughtException (reentrante, encerramento já em andamento):", err);
    } catch {}
    return;
  }
  handlingUncaughtException = true;
  try {
    console.error("uncaughtException:", err);
  } catch {}

  const fallbackTimer = setTimeout(() => {
    process.exit(1);
  }, UNCAUGHT_EXCEPTION_EXIT_TIMEOUT_MS);

  try {
    const result = core.shutdownNow(1);
    if (result && typeof result.catch === "function") {
      result.catch((shutdownErr) => {
        clearTimeout(fallbackTimer);
        try {
          console.error("uncaughtException shutdown error:", shutdownErr);
        } catch {}
        process.exit(1);
      });
    }
  } catch (shutdownErr) {
    clearTimeout(fallbackTimer);
    try {
      console.error("uncaughtException shutdown error:", shutdownErr);
    } catch {}
    process.exit(1);
  }
}

process.on("uncaughtException", handleUncaughtException);

process.on("SIGINT", () => core.shutdownNow(0));
process.on("SIGTERM", () => core.shutdownNow(0));
// Equivalente multiplataforma ao SIGTERM quando rodando sob o Electron (fork):
// no Windows não há sinais POSIX e kill() encerra sem flush de progresso.
process.on("message", (msg) => {
  if (msg && msg.type === "shutdown") core.shutdownNow(0);
});

let server;

// O servidor só sobe quando executado diretamente (`node server.js`). Quando
// `require`'d (testes com node:test), expõe as funções sem bindar porta
// nem tocar em data/ (ensureTools/initPersistence ficam de fora).
if (require.main === module) {
  core.ensureTools();
  // Sobe o listener SÓ depois que a persistência terminar
  core.initPersistence()
    .then(() => {
      server = app.listen(state.PORT, state.HOST, () => {
        state.server = server;
        core.recordActivity();
        const boundPort = server.address().port;
        if (typeof process.send === "function" && process.env.LP_DESKTOP_TOKEN) {
          try {
            process.send({
              type: "server-ready",
              port: boundPort,
              token: process.env.LP_DESKTOP_TOKEN,
            });
          } catch {}
        }
        console.log(`Local Player rodando em http://${state.HOST}:${boundPort}`);
        if (state.HOST === "0.0.0.0" || state.HOST === "::") {
          if (process.env.LP_REMOTE_ADMIN === "1" && !process.env.LP_ADMIN_TOKEN) {
            console.warn("[SECURITY][WARN] Escutando em todas as interfaces com LP_REMOTE_ADMIN=1 sem LP_ADMIN_TOKEN; acesso administrativo remoto bloqueado até definir LP_ADMIN_TOKEN.");
          } else if (process.env.LP_REMOTE_ADMIN === "1" && process.env.LP_ADMIN_TOKEN) {
            console.log("[SECURITY] Escutando em todas as interfaces. Administração remota habilitada apenas via LP_ADMIN_TOKEN.");
          } else {
            console.log("[SECURITY] Escutando em todas as interfaces. Operações administrativas destrutivas restritas a localhost.");
          }
        }
        const libCount = core.getLibraries().length;
        console.log(`Bibliotecas: ${libCount} (padrão: ${state.ROOT})`);
        core.openBrowserInBackground();
        core.startIdleCheckLoop();
      });

      // Duas instâncias simultâneas na mesma porta: sai com mensagem clara
      server.on("error", (err) => {
        if (err.code === "EADDRINUSE") {
          console.error(
            `A porta ${state.PORT} já está em uso: outra instância do Local Player já está rodando. Encerre-a antes de iniciar novamente.`,
          );
          process.exit(1);
        }
        throw err;
      });
    })
    .catch((err) => {
      console.error("Falha ao iniciar persistência:", err && err.message);
      process.exit(1);
    });
} else {
  module.exports = {
    ...core,
    app,
  };
}
