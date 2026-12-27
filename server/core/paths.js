const path = require("path");
const fs = require("fs/promises");
const state = require("../state");

function normalizeForCompare(p) {
  const resolved = path.resolve(p);
  const sep = path.sep;
  const trimmed = resolved.length > 1 && resolved.endsWith(sep) ? resolved.slice(0, -1) : resolved;
  return process.platform === "win32" ? trimmed.toLowerCase() : trimmed;
}

function isSamePath(a, b) {
  if (!a || !b) return false;
  return normalizeForCompare(a) === normalizeForCompare(b);
}

function isSameOrInside(target, base) {
  if (!target || !base) return false;
  const t = normalizeForCompare(target);
  const b = normalizeForCompare(base);
  const sep = path.sep;
  const bWithSep = b.endsWith(sep) ? b : b + sep;
  return t === b || t.startsWith(bWithSep);
}

// Resolve symlinks/junctions do ancestral existente mais próximo e reanexa os
// segmentos que ainda não existem. Fecha bypass onde `fs.stat(abs)` falha
// (ENOENT) mas um diretório pai já é um symlink para fora da fronteira.
async function resolveNearestRealPath(targetPath) {
  let cur = path.resolve(targetPath);
  const tail = [];
  for (;;) {
    try {
      const real = await fs.realpath(cur);
      return tail.length ? path.join(real, ...tail.reverse()) : real;
    } catch {
      const parent = path.dirname(cur);
      if (parent === cur) {
        return path.resolve(targetPath);
      }
      tail.push(path.basename(cur));
      cur = parent;
    }
  }
}

// Garante que um caminho relativo pedido pelo cliente não escapa da raiz da
// biblioteca. `base` opcional ancora a resolução no path canônico de uma
// biblioteca (default: ROOT — caso particular da biblioteca padrão).
function resolveSafeRelPath(relPath, base) {
  if (typeof relPath !== "string" || !relPath || relPath.includes("\0")) return null;
  const normalized = path.normalize(relPath).replace(/^([/\\])+/, "");
  if (normalized === ".." || normalized.startsWith(".." + path.sep) || normalized.startsWith("../")) {
    return null;
  }
  const rootBase = path.resolve(base || state.ROOT);
  const abs = path.resolve(rootBase, normalized);

  if (!isSameOrInside(abs, rootBase)) return null;

  // `rel` é SEMPRE canônico com "/" — mesmo formato da árvore do scan e das
  // URLs (multiplataforma). No Windows, `path.normalize` devolveria "\" e as
  // chaves de progresso deixariam de bater com os paths vindos do scan. O
  // `abs` mantém o separador nativo porque é o que o filesystem consome.
  return { abs, rel: normalized.split(path.sep).join("/") };
}

// Análogo ao resolveSafeRelPath, ancorado no path CANÔNICO de uma biblioteca
// (config confiável) — nunca num path enviado pelo navegador. O rel volta com
// "/" (mesmo contrato); `abs` com o separador nativo do filesystem.
function resolveLibraryRel(lib, rel) {
  if (!lib || typeof lib.path !== "string" || !lib.path) return null;
  return resolveSafeRelPath(rel, lib.path);
}

// Requer que o arquivo esteja DENTRO do path canônico da biblioteca depois de
// resolver symlinks/junctions (realpath). `resolveSafeRelPath` é puramente
// lexical: um symlink DENTRO da biblioteca apontando para fora (ex.:
// link → /etc/passwd, link → o data/ de outra biblioteca) passaria por ele e o
// sendFile/ffmpeg/whisper seguiria o link. Este check fecha a brecha em todos
// os pontos que ABREM o arquivo — nunca servir/processar um alvo que escapa da
// biblioteca autorizada. Sem dependência de suporte a symlink (multiplataforma).
async function fileWithinLibrary(lib, abs) {
  if (!lib || typeof lib.path !== "string" || !lib.path || !abs) return false;
  let realDir;
  try {
    realDir = await fs.realpath(lib.path);
  } catch {
    return false;
  }
  let realFile;
  try {
    realFile = await fs.realpath(abs);
  } catch {
    return false;
  }
  if (!isSameOrInside(realFile, realDir)) return false;
  // Fecha bypass via symlink/junction ou Windows 8.3 short name que aponta
  // para APP_DIR/DATA_DIR quando eles residem dentro da raiz da biblioteca.
  if (state.APP_DIR) {
    try {
      const realApp = await fs.realpath(state.APP_DIR);
      if (!isSameOrInside(realDir, realApp) && isSameOrInside(realFile, realApp)) {
        return false;
      }
    } catch {
      if (!isSameOrInside(realDir, state.APP_DIR) && isSameOrInside(realFile, state.APP_DIR)) {
        return false;
      }
    }
  }
  if (state.DATA_DIR) {
    try {
      const realData = await fs.realpath(state.DATA_DIR);
      if (!isSameOrInside(realDir, realData) && isSameOrInside(realFile, realData)) {
        return false;
      }
    } catch {
      if (!isSameOrInside(realDir, state.DATA_DIR) && isSameOrInside(realFile, state.DATA_DIR)) {
        return false;
      }
    }
  }
  return true;
}

// BUG-001: o primeiro segmento do rel canônico é a pasta do app? O app vive
// DENTRO de ROOT, então `resolveSafeRelPath` deixa passar `_LocalPlayer/*`;
// este check fecha essa brecha em qualquer rota que resolva path de cliente.
// Também protege `DATA_DIR` quando ele vive fora de `APP_DIR` (ex.: Electron
// empacotado em `userData/data` ou `LP_DATA_DIR` externo), exceto quando a
// própria raiz da biblioteca coincide exatamente com `DATA_DIR` (sandboxes de teste).
// Case-exato no Linux, case-insensitive no Windows (filesystem nativo).
function isAppDirRel(safe, lib) {
  if (!safe || !safe.abs) return false;
  if (isSameOrInside(safe.abs, state.APP_DIR)) return true;
  const dataDir = state.DATA_DIR;
  if (dataDir && (!lib || !lib.path || !isSamePath(lib.path, dataDir))) {
    if (isSameOrInside(safe.abs, dataDir)) return true;
  }
  return false;
}

module.exports = {
  isSamePath,
  isSameOrInside,
  resolveNearestRealPath,
  resolveSafeRelPath,
  resolveLibraryRel,
  fileWithinLibrary,
  isAppDirRel,
};
