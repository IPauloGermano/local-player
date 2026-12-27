// Rotas HTTP de mídia original com Range e streaming de transcode fallback

const fs = require("fs/promises");
const fsSync = require("fs");
const path = require("path");
const state = require("../state");
const { requireAdminOrLocal } = require("../core/security");
const { requestLibrary, getDefaultLibrary, getLibraryById } = require("../libraries/registry");
const { resolveLibraryRel, isAppDirRel, fileWithinLibrary } = require("../core/paths");
const { ACTIVE_EXT } = require("../core/scan");
const {
  getTranscodePlan,
  clearTranscodeCache,
  serveGrowingFile,
  TRANSCODED_NAME_RE,
  isClientDisconnectError,
} = require("../transcode/jobs");

function parseMediaRequest(req) {
  let raw = req.path.replace(/^\/media\/?/, "").replace(/^\/+/, "");
  try {
    raw = decodeURIComponent(raw);
  } catch {
    return null;
  }
  let lib = getDefaultLibrary();
  let rel = raw;
  const firstSlash = raw.indexOf("/");
  if (firstSlash !== -1) {
    const head = raw.slice(0, firstSlash);
    const candidate = getLibraryById(head);
    if (candidate) {
      lib = candidate;
      rel = raw.slice(firstSlash + 1);
    }
  }
  if (!lib) return null;
  const safe = resolveLibraryRel(lib, rel);
  if (!safe) return null;
  return { lib, safe };
}

function hasDotSegment(rel) {
  return rel.split("/").some((s) => s.startsWith("."));
}

function registerMediaRoutes(app) {
  // Fallback de compatibilidade: devolve o plano de reprodução
  app.get("/api/video/fallback", async (req, res) => {
    const rel = typeof req.query.path === "string" ? req.query.path : "";
    const lib = requestLibrary(req);
    if (!lib) return res.status(400).json({ error: "unknown library" });
    const safe = resolveLibraryRel(lib, rel);
    if (!safe) return res.status(400).json({ error: "invalid path" });
    if (isAppDirRel(safe, lib)) return res.status(404).json({ error: "invalid path" });
    try {
      const plan = await getTranscodePlan(lib, safe.rel, safe.abs);
      res.json(plan);
    } catch (err) {
      console.error("[TRANSCODE] erro ao preparar fallback:", err.message);
      res.status(500).json({ error: "failed to prepare video" });
    }
  });

  // Limpa o cache de transcoding (spec 29). NUNCA toca progress.json.
  app.post("/api/transcode/clear", requireAdminOrLocal, async (req, res) => {
    try {
      await clearTranscodeCache();
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: "failed to clear transcode cache" });
    }
  });

  // Middleware para normalizar e filtrar acessos a /media
  app.use("/media", (req, res, next) => {
    const parsed = parseMediaRequest(req);
    if (!parsed) return next();
    req.mediaParsed = parsed;
    if (isAppDirRel(parsed.safe, parsed.lib)) return res.status(404).end();
    if (hasDotSegment(parsed.safe.rel)) return res.status(404).end();
    next();
  });

  // Serve vídeos e materiais com suporte nativo a Range requests
  app.get("/media/*", async (req, res, next) => {
    const parsed = req.mediaParsed || parseMediaRequest(req);
    if (!parsed) return res.status(404).end();
    if (!(await fileWithinLibrary(parsed.lib, parsed.safe.abs))) {
      return res.status(404).end();
    }
    let realLib;
    let realFile;
    try {
      realLib = await fs.realpath(parsed.lib.path);
      realFile = await fs.realpath(parsed.safe.abs);
    } catch {
      return res.status(404).end();
    }
    // Revalida dot-segments sobre o caminho real (fecha bypass por symlink ou
    // Windows 8.3 short name como COURSE~1/.courseplayer/progress.json).
    const realRel = path.relative(realLib, realFile).split(path.sep).join("/");
    if (!realRel || realRel.startsWith("..") || hasDotSegment(realRel)) {
      return res.status(404).end();
    }
    if (isAppDirRel({ abs: realFile, rel: realRel }, parsed.lib)) {
      return res.status(404).end();
    }
    const st = await fs.lstat(realFile).catch(() => null);
    if (!st || !st.isFile() || st.isSymbolicLink()) return res.status(404).end();
    // Verifica abertura sem seguir symlink no instante de leitura (TOCTOU)
    let checkFh = null;
    try {
      const flags = fsSync.constants.O_RDONLY | (fsSync.constants.O_NOFOLLOW || 0);
      checkFh = await fs.open(realFile, flags);
    } catch {
      return res.status(404).end();
    } finally {
      if (checkFh) await checkFh.close().catch(() => {});
    }
    res.set("X-Content-Type-Options", "nosniff");
    res.set(
      "Content-Security-Policy",
      "default-src 'none'; script-src 'none'; media-src 'self'; img-src 'self'; style-src 'unsafe-inline'; object-src 'none'; frame-ancestors 'self'",
    );
    if (ACTIVE_EXT.has(path.extname(realFile).toLowerCase())) {
      res.set("Content-Disposition", "attachment");
    }
    return res.sendFile(realFile, (err) => {
      if (!err || isClientDisconnectError(err, req, res)) return;
      next(err);
    });
  });

  // Serve o cache de transcoding (.tmp progressivo ou final)
  app.get("/transcoded/*", async (req, res, next) => {
    const name = req.path.replace(/^\/transcoded\/?/, "");
    const m = TRANSCODED_NAME_RE.exec(name);
    if (!m) return next();

    const cacheName = m[1] + ".mp4";
    const finalPath = path.join(state.TRANSCODE_DIR, cacheName);
    const job = state.transcodeJobs.get(cacheName);
    const active = job && (job.status === "queued" || job.status === "processing");
    if (active) {
      return serveGrowingFile(req, res, job);
    }

    const finalStat = await fs.stat(finalPath).catch(() => null);
    if (finalStat) {
      return res.sendFile(finalPath, (err) => {
        if (!err || isClientDisconnectError(err, req, res)) return;
        next(err);
      });
    }
    return res.status(404).end();
  });
}

module.exports = {
  parseMediaRequest,
  hasDotSegment,
  registerMediaRoutes,
};
