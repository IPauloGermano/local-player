// Detecção de providers e status do ecossistema de IA (Whisper / Modelos)

const fs = require("fs/promises");
const path = require("path");
const state = require("../state");
const {
  AI_TRANSCRIPTION_PROVIDERS,
  HEAVY_WHISPER_MODELS,
  getHardwareProfile,
  loadAiConfig,
} = require("./config");
const { sanitizeTestError } = require("../core/scan");
const { sanitizeDisplayPath } = require("../core/titles");
const { resolveWorkspaceDir, getWorkspaceFreeBytes } = require("../subtitles/workspace");
const { transcriptionAvailability } = require("../subtitles/pipeline");
const { getOcrStatus } = require("../services/ocr");

const BIN_DIR = path.join(state.APP_DIR, "bin");
const MODELS_DIR = path.join(state.APP_DIR, "models");
const WHISPER_BIN = process.env.WHISPER_BIN || null;
const WHISPER_MODEL_DIR = process.env.WHISPER_MODEL_DIR || null;

async function fileExists(p) {
  try { await fs.access(p); return true; } catch { return false; }
}

async function scanDirForNames(dir, prefixes) {
  let names = [];
  try { names = await fs.readdir(dir); } catch { return []; }
  return names.filter(n => prefixes.some(pr => n.startsWith(pr)));
}

function modelSearchPrefix(provider, modelId) {
  const base = provider.modelFilePattern.replace("{model}", modelId);
  const m = base.match(/^(.*)(\.\w+)$/);
  return m ? m[1] : base;
}

async function detectTranscriptionProvider(provider) {
  let binaryAvailable = false;
  if (provider.id === "whisper" && WHISPER_BIN) {
    binaryAvailable = await fileExists(WHISPER_BIN);
  }
  if (!binaryAvailable) {
    binaryAvailable = (await scanDirForNames(BIN_DIR, provider.binaryNames)).length > 0;
  }
  const candidateModelDirs = [
    provider.id === "whisper" && WHISPER_MODEL_DIR ? WHISPER_MODEL_DIR : null,
    path.join(state.DATA_DIR, "models"),
    path.join(state.APP_DIR, "..", "models"),
    path.join(process.cwd(), "models"),
    MODELS_DIR,
  ].filter(Boolean);
  const models = [];
  for (const m of provider.models) {
    let installed = false;
    let sizeBytes = null;
    const prefix = modelSearchPrefix(provider, m.id);
    for (const dir of candidateModelDirs) {
      const found = await scanDirForNames(dir, [prefix]);
      if (found.length) {
        installed = true;
        try { sizeBytes = (await fs.stat(path.join(dir, found[0]))).size; } catch {}
        break;
      }
    }
    models.push({ id: m.id, name: m.name, installed, sizeBytes });
  }
  const installedModel = (models.find(x => x.installed) || {}).id || null;
  return {
    id: provider.id,
    name: provider.name,
    runtime: provider.runtime,
    local: provider.local,
    available: binaryAvailable,
    modelInstalled: !!installedModel,
    installedModel,
    models,
    languages: provider.languages.map(l => ({ id: l.id, name: l.name })),
    capabilities: provider.capabilities || { vad: false, wordTimestamps: false, threads: false },
  };
}

async function getAiStatus() {
  const cfg = await loadAiConfig();
  const hw = getHardwareProfile();
  const transcode = require("../transcode/jobs");
  if ((transcode.ffmpegAvailable === null || transcode.ffprobeAvailable === null) && typeof transcode.ensureTools === "function") {
    await transcode.ensureTools().catch(() => {});
  }
  const ffmpegOk = !!transcode.ffmpegAvailable;
  const ffprobeOk = !!transcode.ffprobeAvailable;

  const transcription = { providers: [], configured: null };
  for (const p of AI_TRANSCRIPTION_PROVIDERS) {
    transcription.providers.push(await detectTranscriptionProvider(p));
  }
  const configuredProvider = transcription.providers.find(p => p.id === cfg.transcription.provider) || null;
  const configuredModelInstalled = configuredProvider
    ? ((configuredProvider.models.find(m => m.id === cfg.transcription.model) || {}).installed ?? false)
    : false;
  const hardwareCompatible = !hw.lowMemory || !HEAVY_WHISPER_MODELS.has(cfg.transcription.model);
  let avail = { available: false, reason: "unavailable", hardwareBlocked: false };
  try {
    avail = await transcriptionAvailability(cfg);
  } catch {}
  transcription.configured = {
    provider: cfg.transcription.provider,
    model: cfg.transcription.model,
    language: cfg.transcription.language,
    enabled: cfg.transcription.enabled,
    available: !!(configuredProvider && configuredProvider.available && ffmpegOk),
    modelInstalled: configuredModelInstalled,
    vad: cfg.transcription.vad === true,
    vadSupported: configuredProvider ? configuredProvider.capabilities?.vad === true : false,
    pregenFirstLesson: cfg.transcription.pregenFirstLesson === true,
    pregenNextLesson: cfg.transcription.pregenNextLesson === true,
    background: cfg.transcription.background === true,
    canGenerate: avail.available === true,
    availabilityReason: avail.reason || null,
    hardwareCompatible,
    recommendedModel: hw.recommendedTranscriptionModel,
  };
  const llm = {
    providers: cfg.llm.providers.map(p => ({
      id: p.id,
      type: p.type,
      name: p.name,
      baseUrl: p.baseUrl,
      defaultModel: p.defaultModel,
      hasApiKey: !!p.apiKey,
      configured: !!p.baseUrl,
    })),
  };
  let workspace = {
    mode: cfg.workspace.mode,
    dir: cfg.workspace.dir ? sanitizeDisplayPath(cfg.workspace.dir) : cfg.workspace.dir,
    dirResolved: null,
    freeBytes: null,
    error: null,
  };
  try {
    const resolved = await resolveWorkspaceDir(cfg);
    workspace.dirResolved = sanitizeDisplayPath(resolved);
    workspace.freeBytes = await getWorkspaceFreeBytes(resolved);
  } catch (err) {
    workspace.error = sanitizeTestError(err.message || "workspace error");
  }
  let ocr = null;
  try {
    ocr = await getOcrStatus(cfg);
  } catch {
    ocr = { enabled: false, engine: "off", canRunOffline: false, installedLanguages: [] };
  }
  const binaries = {
    ffmpeg: ffmpegOk,
    ffprobe: ffprobeOk,
    whisper: !!(configuredProvider && configuredProvider.available),
    tesseract: !!(ocr && ocr.tesseractCliAvailable),
    pdftoppm: !!(ocr && ocr.pdftoppmAvailable),
  };
  return { hardware: hw, binaries, transcription, llm, ocr, advanced: cfg.advanced, workspace, updatedAt: cfg.updatedAt };
}

async function dirSize(dir) {
  let total = 0;
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) total += await dirSize(p);
    else if (e.isFile()) total += (await fs.stat(p).catch(() => null))?.size || 0;
  }
  return total;
}

module.exports = {
  BIN_DIR,
  MODELS_DIR,
  WHISPER_BIN,
  WHISPER_MODEL_DIR,
  fileExists,
  scanDirForNames,
  modelSearchPrefix,
  detectTranscriptionProvider,
  getAiStatus,
  dirSize,
};
