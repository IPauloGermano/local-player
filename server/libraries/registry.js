const path = require("path");
const os = require("os");
const fs = require("fs/promises");
const crypto = require("crypto");
const { writeFileAtomic, readJsonFile } = require("../core/fs-atomic");
const {
  resolveLibraryRel,
  isSameOrInside,
  resolveNearestRealPath,
} = require("../core/paths");
const state = require("../state");
const {
  APP_DIR,
  ROOT,
  DEFAULT_LIBRARY_ID,
} = state;

const SAFE_LIBRARY_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const RESERVED_LIBRARY_ID_RE = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;

function isValidLibraryId(id) {
  if (typeof id !== "string" || !id) return false;
  if (id === "." || id === ".." || id.includes("..")) return false;
  if (!SAFE_LIBRARY_ID_RE.test(id)) return false;
  if (RESERVED_LIBRARY_ID_RE.test(id)) return false;
  return true;
}

function defaultLibraryEntry() {
  return {
    id: DEFAULT_LIBRARY_ID,
    name: path.basename(ROOT) || "Biblioteca padrão",
    path: ROOT,
    enabled: true,
    isDefault: true,
    createdAt: Date.now(),
  };
}

function getLibraries() {
  return state.librariesCache || [];
}

function getLibraryById(id, options = {}) {
  if (typeof id !== "string") return null;
  const found = getLibraries().find((l) => l.id === id) || null;
  if (!found) return null;
  if (!options.includeDisabled && found.enabled === false) return null;
  return found;
}

function getDefaultLibrary() {
  const libs = getLibraries();
  return (
    libs.find((l) => l.isDefault && l.enabled !== false) ||
    libs.find((l) => l.enabled !== false) ||
    null
  );
}

// Resolve a biblioteca de uma requisição: `libraryId` explícito (query/body) ou
// a biblioteca padrão quando ausente. Id desconhecido → null (o caller responde
// 400 — nunca degrada silenciosamente para a padrão num id digitado errado).
function requestLibrary(req) {
  if (!req) return getDefaultLibrary();
  if (typeof req === "string") {
    return getLibraryById(req) || null;
  }
  const id =
    (req.query && typeof req.query.libraryId === "string" && req.query.libraryId) ||
    (req.query && typeof req.query.libId === "string" && req.query.libId) ||
    (req.body && typeof req.body.libraryId === "string" && req.body.libraryId) ||
    (req.body && typeof req.body.libId === "string" && req.body.libId) ||
    "";
  if (!id) return getDefaultLibrary();
  return getLibraryById(id);
}

async function persistLibraries() {
  const data = { libraries: getLibraries(), updatedAt: Date.now() };
  const serialized = JSON.stringify(data, null, 2);
  const current = await readJsonFile(state.LIBRARIES_FILE);
  if (current.ok && current.raw === serialized) return;
  await writeFileAtomic(state.LIBRARIES_FILE, serialized);
}

// Garante uma identidade portátil (.courseplayer/library.json) gravada na raiz
// da própria biblioteca. Se o drive/pasta já foi usado antes em outra máquina
// ou na versão Web, recupera o mesmo id estável para preservar todos os hashes
// de legendas (sha1(libId\0rel)) e chaves de progresso sem forçar regeração.
async function ensureLibraryDiskId(libPath, proposedId = null, libName = null) {
  const safeProposed = isValidLibraryId(proposedId) ? proposedId : crypto.randomUUID();
  if (!libPath || typeof libPath !== "string") return safeProposed;
  try {
    const metaFile = path.join(libPath, ".courseplayer", "library.json");
    const realLib = await resolveNearestRealPath(libPath);
    const realMeta = await resolveNearestRealPath(metaFile);
    if (!isSameOrInside(realMeta, realLib)) {
      return safeProposed;
    }
    const read = await readJsonFile(realMeta);
    if (read.ok && read.parsed && typeof read.parsed.id === "string") {
      const candidate = read.parsed.id.trim();
      if (isValidLibraryId(candidate) && candidate !== DEFAULT_LIBRARY_ID) {
        return candidate;
      }
    }
    const finalId = safeProposed;
    const libStat = await fs.stat(realLib).catch(() => null);
    if (!libStat || !libStat.isDirectory()) {
      return finalId;
    }
    const metaDir = path.dirname(realMeta);
    if (!isSameOrInside(metaDir, realLib)) return finalId;
    await fs.mkdir(metaDir, { recursive: true }).catch(() => {});
    const realMetaDir = await resolveNearestRealPath(metaDir);
    if (!isSameOrInside(realMetaDir, realLib)) return finalId;
    await writeFileAtomic(
      path.join(realMetaDir, "library.json"),
      JSON.stringify({ id: finalId, name: libName || path.basename(libPath) }, null, 2),
    ).catch(() => {});
    return finalId;
  } catch {
    return safeProposed;
  }
}

// Carrega o registry do disco. Arquivo ausente → semeia a biblioteca
// padrão; corrompido → preserva o original como .corrupt-<ts> e re-semeia.
async function loadLibraries() {
  const read = await readJsonFile(state.LIBRARIES_FILE);
  let entries = null;
  if (read.ok && read.parsed && Array.isArray(read.parsed.libraries)) {
    entries = read.parsed.libraries.filter(
      (l) => l && typeof l.id === "string" && typeof l.path === "string",
    );
  } else if (read.raw !== null) {
    console.log(
      `[LIBRARIES] ${path.basename(state.LIBRARIES_FILE)} ilegível; renomeado para .corrupt-<ts> e re-semeado`,
    );
    await fs
      .rename(state.LIBRARIES_FILE, `${state.LIBRARIES_FILE}.corrupt-${Date.now()}`)
      .catch(() => {});
  }
  if (entries === null) {
    // Arquivo não existia ou estava corrompido: semeia a biblioteca padrão inicial
    entries = [defaultLibraryEntry()];
  } else if (!entries.some((l) => l.isDefault || l.id === DEFAULT_LIBRARY_ID)) {
    entries.unshift(defaultLibraryEntry());
  }

  // Sincroniza com a identidade persistente do disco (.courseplayer/library.json)
  let needsPersist = false;
  const seenIds = new Set();
  for (const l of entries) {
    if (!l.isDefault && l.path && typeof l.path === "string") {
      const safeInitial = isValidLibraryId(l.id) ? l.id : crypto.randomUUID();
      if (safeInitial !== l.id) {
        l.id = safeInitial;
        needsPersist = true;
      }
      let diskId = await ensureLibraryDiskId(l.path, l.id, l.name);
      if (!isValidLibraryId(diskId) || diskId === DEFAULT_LIBRARY_ID || seenIds.has(diskId)) {
        diskId = crypto.randomUUID();
        needsPersist = true;
      }
      if (diskId !== l.id) {
        l.id = diskId;
        needsPersist = true;
      }
    } else if (!isValidLibraryId(l.id)) {
      l.id = DEFAULT_LIBRARY_ID;
      needsPersist = true;
    }
    seenIds.add(l.id);
  }

  state.librariesCache = entries;
  if (needsPersist) {
    await persistLibraries().catch(() => {});
  }
  return state.librariesCache;
}

async function initLibraries() {
  await loadLibraries();
  return getLibraries();
}

// Valida e canonicaliza um path proposto de biblioteca. NUNCA toca o filesystem
// além do realpath (resolve symlinks/junctions). Regras da auditoria §6/§13:
// absoluto obrigatório, sem NUL/traversal, dir proibido (app/data/public/
// node_modules) e sem aninhamento com bibliotecas existentes.
async function validateLibraryPath(inputPath, ignoreLibId = null) {
  if (typeof inputPath !== "string") {
    return { ok: false, error: "path deve ser uma string" };
  }
  let p = inputPath.trim();
  if (
    (p.startsWith('"') && p.endsWith('"')) ||
    (p.startsWith("'") && p.endsWith("'"))
  ) {
    p = p.slice(1, -1).trim();
  }
  if (!p) return { ok: false, error: "path vazio" };
  if (p.includes("\0")) return { ok: false, error: "path inválido" };

  // Expansão amigável de home (~/ ou ~)
  if (p === "~" || p.startsWith("~/") || p.startsWith("~\\")) {
    p = path.join(os.homedir(), p.slice(1));
  }

  // Conversão de caminhos do Windows no Linux (ex.: C:\Users\... ou C:/...)
  if (process.platform === "linux" && /^[a-zA-Z]:[/\\]/.test(p)) {
    const drive = p[0].toLowerCase();
    const rest = p.slice(2).replace(/\\/g, "/");
    const mntDrive = `/mnt/${drive}`;
    let mntExists = false;
    try {
      await fs.access(mntDrive);
      mntExists = true;
    } catch {}
    if (!mntExists) {
      return {
        ok: false,
        error: `A unidade ${drive.toUpperCase()}: não está acessível no WSL (${mntDrive} não encontrado). Para montá-la no WSL, execute no terminal: sudo mkdir -p ${mntDrive} && sudo mount -t drvfs ${drive.toUpperCase()}: ${mntDrive} (ou execute o Local Player nativamente no Windows).`,
      };
    }
    p = `${mntDrive}${rest.startsWith("/") ? "" : "/"}${rest}`;
  }

  if (!path.isAbsolute(p)) {
    return {
      ok: false,
      error: `path deve ser absoluto (ex.: /caminho/completo ou ~/pasta). Caminho informado: "${p}"`,
    };
  }

  let abs = path.resolve(p);
  try {
    const stat = await fs.stat(abs);
    if (!stat.isDirectory()) {
      return { ok: false, error: "o caminho deve ser um diretório, não um arquivo" };
    }
    abs = await fs.realpath(abs); // resolve symlinks/junctions → canônico
  } catch (err) {
    // Permite caminhos ainda inexistentes (ex.: disco desmontado), mas resolve
    // symlinks/junctions no ancestral existente mais próximo para impedir bypass.
    if (err && err.code !== "ENOENT" && err.code !== "ENOTDIR") {
      return { ok: false, error: "caminho inacessível ou inválido" };
    }
    abs = await resolveNearestRealPath(abs);
  }
  // Diretórios proibidos: a pasta do app (e subdirs) e a pasta de dados.
  const appDir = state.APP_DIR;
  const forbidden = [
    appDir,
    path.join(appDir, "public"),
    path.join(appDir, "node_modules"),
    state.DATA_DIR,
  ];
  for (const dir of forbidden) {
    const canon = await resolveNearestRealPath(dir);
    if (isSameOrInside(abs, canon) || isSameOrInside(canon, abs)) {
      return { ok: false, error: "diretório proibido (pasta do app/data)" };
    }
  }
  // Aninhamento com bibliotecas ativas (ancestral/descendente) — evita
  // raízes ambíguas e double-scan. Bibliotecas desativadas não conflitam.
  for (const lib of getLibraries()) {
    if (ignoreLibId && lib.id === ignoreLibId) continue;
    if (lib.enabled === false) continue;
    const canonLib = await resolveNearestRealPath(lib.path);
    if (isSameOrInside(abs, canonLib) || isSameOrInside(canonLib, abs)) {
      return {
        ok: false,
        error: `path conflita com biblioteca existente "${lib.name || lib.id}" (${lib.path})`,
      };
    }
  }
  return { ok: true, path: abs };
}

function setLibraries(entries) {
  state.librariesCache = entries;
  return state.librariesCache;
}

function addLibrary(entry) {
  state.librariesCache = getLibraries().concat(entry);
  return state.librariesCache;
}

function removeLibrary(id) {
  state.librariesCache = getLibraries().filter((l) => l.id !== id);
  return state.librariesCache;
}

module.exports = {
  get librariesCache() { return state.librariesCache; },
  set librariesCache(v) { state.librariesCache = v; },
  setLibraries,
  addLibrary,
  removeLibrary,
  isValidLibraryId,
  defaultLibraryEntry,
  getLibraries,
  getLibraryById,
  getDefaultLibrary,
  requestLibrary,
  persistLibraries,
  ensureLibraryDiskId,
  loadLibraries,
  initLibraries,
  validateLibraryPath,
  resolveLibraryRel,
};
