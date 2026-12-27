// Escrita atômica e leitura resiliente de arquivos no disco
const fs = require("fs/promises");
const fsSync = require("fs");
const crypto = require("crypto");
const path = require("path");
const { spawn } = require("child_process");

const ATOMIC_OPEN_FLAGS =
  fsSync.constants.O_WRONLY |
  fsSync.constants.O_CREAT |
  fsSync.constants.O_EXCL |
  (fsSync.constants.O_NOFOLLOW || 0);

// Lê um arquivo JSON e valida a forma esperada (objeto não-vazio). `raw` é
// preservado para distinguir "arquivo inexistente" de "arquivo corrompido".
async function readJsonFile(file) {
  let raw;
  try {
    raw = await fs.readFile(file, "utf8");
  } catch {
    return { ok: false, raw: null, parsed: null };
  }
  try {
    const parsed = JSON.parse(raw);
    const ok = parsed && typeof parsed === "object" && !Array.isArray(parsed);
    return { ok, raw, parsed: ok ? parsed : null };
  } catch {
    // JSON inválido: o arquivo existe mas está corrompido.
    return { ok: false, raw, parsed: null };
  }
}

// Escrita atômica e durável: o conteúdo vai para um arquivo temporário
// exclusivo, é sincronizado no disco (fsync) e só então renomeado sobre o
// destino. O fsync antes do rename garante que os dados sobrevivam a um
// desligamento brusco (restart do sistema, queda de energia, desmontagem do
// pendrive) — sem ele, o kernel pode descartar o buffer não sincronizado e
// o arquivo final fica truncado/corrompido.
async function writeFileAtomic(file, content, options = {}) {
  const dir = path.dirname(file);
  const mode = Number.isInteger(options.mode) ? options.mode : 0o644;
  await fs.mkdir(dir, { recursive: true });
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(8).toString("hex")}.tmp`;
  const fh = await fs.open(tmp, ATOMIC_OPEN_FLAGS, mode);
  try {
    await fh.writeFile(content, "utf8");
    await fh.sync();
  } catch (err) {
    try { await fh.close(); } catch {}
    try { await fs.unlink(tmp); } catch {}
    throw err;
  }
  await fh.close();
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        await fs.rename(tmp, file);
        break;
      } catch (err) {
        const retryable =
          process.platform === "win32" &&
          (err.code === "EPERM" || err.code === "EACCES" || err.code === "EBUSY");
        if (!retryable || attempt >= 5) throw err;
        await new Promise((r) => setTimeout(r, 10 * (attempt + 1)));
      }
    }
  } catch (err) {
    try { await fs.unlink(tmp); } catch {}
    throw err;
  }
  try {
    const dirFh = await fs.open(dir, "r");
    try {
      await dirFh.sync();
    } finally {
      await dirFh.close();
    }
  } catch {
    // fsync de diretório não é suportado em todos os sistemas/filesystems;
    // sem ele a escrita atômica continua funcionando.
  }
}

// Versão SÍNCRONA da escrita atômica, usada apenas no shutdown (o processo
// está sendo encerrado e não pode esperar I/O async). Mesmo contrato:
// temporário exclusivo → fsync → rename sobre o destino. Se a energia cair no
// meio, o jobs.json original permanece íntegro (nunca fica truncado).
function writeFileAtomicSync(file, content, options = {}) {
  const dir = path.dirname(file);
  const mode = Number.isInteger(options.mode) ? options.mode : 0o644;
  const tmp = path.join(dir, `.${path.basename(file)}.${process.pid}.${crypto.randomBytes(8).toString("hex")}.tmp`);
  let fd;
  try {
    fd = fsSync.openSync(tmp, ATOMIC_OPEN_FLAGS, mode);
    fsSync.writeSync(fd, content, null, "utf8");
    fsSync.fsyncSync(fd);
  } catch (err) {
    if (fd !== undefined) {
      try { fsSync.closeSync(fd); } catch {}
      fd = undefined;
    }
    try { fsSync.unlinkSync(tmp); } catch {}
    throw err;
  }
  try { fsSync.closeSync(fd); } catch {}
  try {
    fsSync.renameSync(tmp, file);
  } catch (err) {
    try { fsSync.unlinkSync(tmp); } catch {}
    throw err;
  }
}

// Durabilidade no vfat: fsync+rename da writeFileAtomic não garantem que a
// tabela FAT/entrada de diretório chegou ao dispositivo físico — numa remoção
// brusca o progress.json e o backup podem ser zerados juntos. `sync -f`
// (syncfs do Linux, coreutils) força o flush de TODA a filesystem que contém
// o arquivo, fechando essa janela. Fire-and-forget coalescido (um sync por
// vez).
let volumeSyncRunning = false;
let lastVolumeSyncAt = 0;
let volumeSyncTimer = null;
let volumeSyncSpawns = 0;
const pendingVolumeSyncFiles = new Set();

function getVolumeSyncCooldownMs() {
  const raw = Number(process.env.LP_VOLUME_SYNC_COOLDOWN_MS);
  if (Number.isFinite(raw) && raw >= 0) return raw;
  return 30000;
}

function runVolumeSyncNow(files) {
  if (process.platform !== "linux" || process.env.LP_DISABLE_VOLUME_SYNC === "1") return;
  const targets = Array.from(files).filter(Boolean);
  if (!targets.length || volumeSyncRunning) return;
  volumeSyncRunning = true;
  lastVolumeSyncAt = Date.now();
  volumeSyncSpawns += 1;
  try {
    const child = spawn("sync", ["-f", ...targets], { stdio: "ignore" });
    const done = () => {
      volumeSyncRunning = false;
      if (pendingVolumeSyncFiles.size > 0 && !volumeSyncTimer) {
        scheduleNextVolumeSync();
      }
    };
    child.on("exit", done);
    child.on("error", done);
  } catch {
    volumeSyncRunning = false;
  }
}

function scheduleNextVolumeSync() {
  if (volumeSyncTimer || pendingVolumeSyncFiles.size === 0) return;
  const cooldownMs = getVolumeSyncCooldownMs();
  const elapsed = Date.now() - lastVolumeSyncAt;
  const delay = Math.max(50, cooldownMs - elapsed);
  volumeSyncTimer = setTimeout(() => {
    volumeSyncTimer = null;
    if (volumeSyncRunning || pendingVolumeSyncFiles.size === 0) return;
    const batch = Array.from(pendingVolumeSyncFiles);
    pendingVolumeSyncFiles.clear();
    runVolumeSyncNow(batch);
  }, delay);
  if (volumeSyncTimer.unref) volumeSyncTimer.unref();
}

function requestVolumeSync(file) {
  if (!file || process.platform !== "linux" || process.env.LP_DISABLE_VOLUME_SYNC === "1") return;
  pendingVolumeSyncFiles.add(file);
  const cooldownMs = getVolumeSyncCooldownMs();
  const elapsed = Date.now() - lastVolumeSyncAt;
  if (!volumeSyncRunning && elapsed >= cooldownMs) {
    if (volumeSyncTimer) {
      clearTimeout(volumeSyncTimer);
      volumeSyncTimer = null;
    }
    const batch = Array.from(pendingVolumeSyncFiles);
    pendingVolumeSyncFiles.clear();
    runVolumeSyncNow(batch);
    return;
  }
  scheduleNextVolumeSync();
}

async function flushVolumeSync(timeoutMs = 3000) {
  if (volumeSyncTimer) {
    clearTimeout(volumeSyncTimer);
    volumeSyncTimer = null;
  }
  if (process.platform !== "linux" || process.env.LP_DISABLE_VOLUME_SYNC === "1") {
    pendingVolumeSyncFiles.clear();
    return;
  }
  const targets = Array.from(pendingVolumeSyncFiles).filter(Boolean);
  pendingVolumeSyncFiles.clear();
  if (!targets.length) return;
  await new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const t = setTimeout(finish, timeoutMs);
    if (t.unref) t.unref();
    try {
      volumeSyncSpawns += 1;
      const child = spawn("sync", ["-f", ...targets], { stdio: "ignore" });
      child.on("exit", finish);
      child.on("error", finish);
    } catch {
      finish();
    }
  });
}

function getVolumeSyncStats() {
  return {
    spawns: volumeSyncSpawns,
    lastSyncAt: lastVolumeSyncAt,
    pendingCount: pendingVolumeSyncFiles.size,
  };
}

module.exports = {
  readJsonFile,
  writeFileAtomic,
  writeFileAtomicSync,
  requestVolumeSync,
  flushVolumeSync,
  getVolumeSyncStats,
};
