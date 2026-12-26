"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const express = require("express");

const state = require("../server/state");
const { isAppDirRel, resolveNearestRealPath } = require("../server/core/paths");
const { validateLibraryPath, setLibraries } = require("../server/libraries/registry");
const { subtitleCacheName } = require("../server/ai/subtitles-helpers");
const { writeCourseSubtitle } = require("../server/subtitles/vtt");
const { registerSubtitleRoutes } = require("../server/subtitles/routes");
const { registerAiRoutes } = require("../server/ai/routes");
const { registerSystemRoutes } = require("../server/system/routes");
const { registerTutorRoutes } = require("../server/tutor/routes");
const { isLinkLocalOrMetadataHost, validateLlmEndpointUrl } = require("../server/services/web-search");
const { validateOcrServiceUrl } = require("../server/services/ocr");
const { callLlmOnce } = require("../server/tutor/agent-loop");
const { streamLlmChat } = require("../server/tutor/chat");

const LINK_TYPE = process.platform === "win32" ? "junction" : "dir";

function tmpDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function startSubtitleTestApp(dataDir, libRoot) {
  const prevDataDir = process.env.LP_DATA_DIR;
  const prevRootDir = process.env.LP_ROOT_DIR;
  process.env.LP_DATA_DIR = dataDir;
  process.env.LP_ROOT_DIR = libRoot;
  const prevLibs = setLibraries([
    {
      id: "default",
      name: "Default",
      path: libRoot,
      enabled: true,
      isDefault: true,
      createdAt: Date.now(),
    },
  ]);

  const app = express();
  app.use(express.json());
  registerSubtitleRoutes(app);

  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
      resolve({
        base: `http://127.0.0.1:${server.address().port}`,
        close: async () => {
          await new Promise((r) => server.close(r));
          setLibraries(prevLibs);
          if (prevDataDir === undefined) delete process.env.LP_DATA_DIR;
          else process.env.LP_DATA_DIR = prevDataDir;
          if (prevRootDir === undefined) delete process.env.LP_ROOT_DIR;
          else process.env.LP_ROOT_DIR = prevRootDir;
        },
      });
    });
  });
}

test("Achado 1: GET /subtitles/:name bloqueia escape via symlink (await em fileWithinLibrary)", async () => {
  const dataDir = tmpDir("lp-sec-data-");
  const libDir = tmpDir("lp-sec-lib-");
  const outsideDir = tmpDir("lp-sec-out-");
  const rel = "escape/aula.mp4";
  const hash = subtitleCacheName("default", rel);

  try {
    const outsideSubDir = path.join(outsideDir, ".courseplayer", "subtitles");
    fs.mkdirSync(outsideSubDir, { recursive: true });
    fs.writeFileSync(path.join(outsideDir, "aula.mp4"), "fake");
    fs.writeFileSync(
      path.join(outsideSubDir, `${hash}.vtt`),
      "WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nSEGREDO\n",
    );
    fs.symlinkSync(outsideDir, path.join(libDir, "escape"), LINK_TYPE);

    const srv = await startSubtitleTestApp(dataDir, libDir);
    try {
      const res = await fetch(`${srv.base}/subtitles/${hash}.vtt?rel=${encodeURIComponent(rel)}`);
      assert.equal(res.status, 400, "Symlink apontando para fora da biblioteca deve ser rejeitado com 400");
      const text = await res.text();
      assert.equal(text.includes("SEGREDO"), false);
    } finally {
      await srv.close();
    }
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
    fs.rmSync(libDir, { recursive: true, force: true });
    fs.rmSync(outsideDir, { recursive: true, force: true });
  }
});

test("Achado 2: rotas de legendas (editor, save, export, status) e writeCourseSubtitle bloqueiam symlink externo", async () => {
  const dataDir = tmpDir("lp-sec-data2-");
  const libDir = tmpDir("lp-sec-lib2-");
  const outsideDir = tmpDir("lp-sec-out2-");
  const rel = "link/aula.mp4";
  const hash = subtitleCacheName("default", rel);

  try {
    fs.writeFileSync(path.join(outsideDir, "aula.mp4"), "fake");
    fs.symlinkSync(outsideDir, path.join(libDir, "link"), LINK_TYPE);

    const srv = await startSubtitleTestApp(dataDir, libDir);
    try {
      const editorRes = await fetch(`${srv.base}/api/subtitles/editor?path=${encodeURIComponent(rel)}`);
      assert.equal(editorRes.status, 400, "editor deve rejeitar symlink externo");

      const exportRes = await fetch(`${srv.base}/api/subtitles/export?path=${encodeURIComponent(rel)}`);
      assert.equal(exportRes.status, 400, "export deve rejeitar symlink externo");

      const statusRes = await fetch(`${srv.base}/api/subtitles/status?path=${encodeURIComponent(rel)}`);
      assert.equal(statusRes.status, 400, "status deve rejeitar symlink externo");

      const saveRes = await fetch(`${srv.base}/api/subtitles/save?path=${encodeURIComponent(rel)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          segments: [{ id: "1", start: 0, end: 1, text: "teste" }],
        }),
      });
      assert.equal(saveRes.status, 400, "save deve rejeitar symlink externo");
      assert.equal(
        fs.existsSync(path.join(outsideDir, ".courseplayer", "subtitles", `${hash}.vtt`)),
        false,
        "Não deve gravar VTT fora da biblioteca",
      );

      const directWrite = await writeCourseSubtitle(
        { id: "default", path: libDir },
        rel,
        hash,
        "WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nnao\n",
      );
      assert.equal(directWrite, false, "writeCourseSubtitle deve recusar escrita via symlink externo");
      assert.equal(
        fs.existsSync(path.join(outsideDir, ".courseplayer")),
        false,
        "Não deve criar .courseplayer fora da biblioteca",
      );
    } finally {
      await srv.close();
    }
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
    fs.rmSync(libDir, { recursive: true, force: true });
    fs.rmSync(outsideDir, { recursive: true, force: true });
  }
});

test("Achado 3: validateLibraryPath bloqueia subcaminho inexistente sob symlink para APP_DIR/DATA_DIR", async () => {
  const tmpParent = tmpDir("lp-sec-val-");
  const fakeDataDir = tmpDir("lp-sec-extdata-");
  const prevDataDir = process.env.LP_DATA_DIR;
  process.env.LP_DATA_DIR = fakeDataDir;

  try {
    const linkToData = path.join(tmpParent, "link-data");
    fs.symlinkSync(fakeDataDir, linkToData, LINK_TYPE);
    const nonExistentChild = path.join(linkToData, "futuro-subdir");

    const resolved = await resolveNearestRealPath(nonExistentChild);
    assert.equal(resolved, path.join(fs.realpathSync(fakeDataDir), "futuro-subdir"));

    const res = await validateLibraryPath(nonExistentChild);
    assert.equal(res.ok, false, "Não deve aceitar caminho inexistente sob symlink que aponta para DATA_DIR");
    assert.match(res.error, /proibido/i);
  } finally {
    if (prevDataDir === undefined) delete process.env.LP_DATA_DIR;
    else process.env.LP_DATA_DIR = prevDataDir;
    fs.rmSync(tmpParent, { recursive: true, force: true });
    fs.rmSync(fakeDataDir, { recursive: true, force: true });
  }
});

test("Achado 3: validateLibraryPath compara diretórios proibidos sem diferenciar maiúsculas no win32", async () => {
  const originalPlatform = process.platform;
  try {
    Object.defineProperty(process, "platform", { value: "win32", configurable: true });
    const upperData = state.DATA_DIR.toUpperCase();
    const res = await validateLibraryPath(path.join(upperData, "nao-existe"));
    assert.equal(res.ok, false, "Deve bloquear DATA_DIR mesmo com casing diferente no win32");
    assert.match(res.error, /proibido/i);
  } finally {
    Object.defineProperty(process, "platform", { value: originalPlatform, configurable: true });
  }
});

test("Achado 3: isAppDirRel protege DATA_DIR externo sem quebrar sandbox onde lib.path === DATA_DIR", () => {
  const extData = tmpDir("lp-sec-isapp-data-");
  const libDir = tmpDir("lp-sec-isapp-lib-");
  const prevDataDir = process.env.LP_DATA_DIR;
  process.env.LP_DATA_DIR = extData;

  try {
    // Biblioteca apontando para outro diretório (ex.: parent de DATA_DIR) não pode expor ai-config.json
    const secretInData = { abs: path.join(extData, "ai-config.json") };
    assert.equal(isAppDirRel(secretInData, { path: libDir }), true);

    // Sandbox de teste onde LP_ROOT_DIR === LP_DATA_DIR continua funcionando
    const videoInSandbox = { abs: path.join(extData, "Curso", "aula.mp4") };
    assert.equal(isAppDirRel(videoInSandbox, { path: extData }), false);
  } finally {
    if (prevDataDir === undefined) delete process.env.LP_DATA_DIR;
    else process.env.LP_DATA_DIR = prevDataDir;
    fs.rmSync(extData, { recursive: true, force: true });
    fs.rmSync(libDir, { recursive: true, force: true });
  }
});

test("Achado 4: validateOcrServiceUrl e validateLlmEndpointUrl bloqueiam metadata/link-local em IPv4 e IPv6 mapeado", async () => {
  const blockedUrls = [
    "http://169.254.169.254/latest/meta-data/",
    "http://169.254.1.1:8080/",
    "http://[::ffff:169.254.169.254]/v1",
    "http://[::ffff:a9fe:a9fe]/v1",
    "http://[::169.254.169.254]/v1",
    "http://[2002:a9fe:a9fe::]/v1",
    "http://[fe80::1]/v1",
    "http://[fd00:ec2::254]/v1",
    "http://metadata.google.internal/computeMetadata/v1/",
    "http://2852039166/latest/meta-data/",
  ];

  for (const url of blockedUrls) {
    const rLlm = await validateLlmEndpointUrl(url);
    assert.equal(rLlm.ok, false, `validateLlmEndpointUrl deveria bloquear ${url}`);
    const rOcr = await validateOcrServiceUrl(url);
    assert.equal(rOcr.ok, false, `validateOcrServiceUrl deveria bloquear ${url}`);
  }

  assert.equal(isLinkLocalOrMetadataHost("::ffff:169.254.169.254"), true);
  assert.equal(isLinkLocalOrMetadataHost("127.0.0.1"), false);
  assert.equal(isLinkLocalOrMetadataHost("::1"), false);

  for (const allowed of [
    "http://127.0.0.1:11434/v1/chat/completions",
    "http://[::1]:11434/v1/chat/completions",
    "http://localhost:1234/v1/chat/completions",
    "http://192.168.1.10:8080/v1/chat/completions",
  ]) {
    const r = await validateOcrServiceUrl(allowed);
    assert.equal(r.ok, true, `${allowed} deveria continuar permitido: ${r.error || ""}`);
  }
});

test("Achado 4: callLlmOnce e streamLlmChat não seguem redirect 302", async () => {
  let canaryHits = 0;
  const canary = http.createServer((req, res) => {
    canaryHits++;
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
  });
  await new Promise((r) => canary.listen(0, "127.0.0.1", r));
  const canaryUrl = `http://127.0.0.1:${canary.address().port}/secret`;

  const redirector = http.createServer((req, res) => {
    res.writeHead(302, { Location: canaryUrl });
    res.end();
  });
  await new Promise((r) => redirector.listen(0, "127.0.0.1", r));
  const baseUrl = `http://127.0.0.1:${redirector.address().port}`;

  try {
    const onceRes = await callLlmOnce({
      url: `${baseUrl}/chat/completions`,
      apiKey: "dummy-key",
      payload: { model: "x", messages: [] },
    });
    assert.equal(onceRes.ok, false);
    assert.equal(onceRes.status, 302);
    assert.equal(canaryHits, 0, "callLlmOnce não deve seguir redirect 302");

    let sseBody = "";
    const fakeRes = {
      write: (chunk) => { sseBody += chunk; },
      end: () => {},
    };
    await streamLlmChat({
      provider: { type: "openai-compatible", baseUrl, apiKey: "dummy-key" },
      model: "x",
      temperature: 0,
      messages: [{ role: "user", content: "hi" }],
      systemPrompt: "sys",
      res: fakeRes,
      timeoutMs: 5000,
    });
    assert.equal(canaryHits, 0, "streamLlmChat não deve seguir redirect 302");
    assert.match(sseBody, /HTTP 302/);
  } finally {
    await new Promise((r) => canary.close(r));
    await new Promise((r) => redirector.close(r));
  }
});

test("Achado 5: GET /api/ai/models/info mascara diretório home e rotas protegidas exigem requireAdminOrLocal", async () => {
  const app = express();
  app.use(express.json());
  registerAiRoutes(app);
  registerSystemRoutes(app);
  registerSubtitleRoutes(app);
  registerTutorRoutes(app);

  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    const infoRes = await fetch(`${base}/api/ai/models/info`);
    assert.equal(infoRes.status, 200);
    const info = await infoRes.json();
    const home = os.homedir();
    if (home && info.modelDir && home.length > 2) {
      assert.equal(
        info.modelDir.toLowerCase().startsWith(home.toLowerCase()),
        false,
        `modelDir não deve vazar path absoluto do home: ${info.modelDir}`,
      );
    }

    // Cross-site deve ser bloqueado por requireAdminOrLocal
    const guarded = [
      ["GET", "/api/logs"],
      ["GET", "/api/tutor/video/verify?id=dQw4w9WgXcQ"],
      ["GET", "/api/tutor/video/search?query=test"],
      ["POST", "/api/subtitles/save?path=a/b.mp4"],
      ["POST", "/api/subtitles/generate?path=a/b.mp4"],
      ["POST", "/api/subtitles/generate-course?path=a"],
      ["POST", "/api/subtitles/cancel?path=a/b.mp4"],
      ["POST", "/api/subtitles/translate"],
      ["POST", "/api/tutor/chat"],
      ["POST", "/api/study/quiz"],
      ["POST", "/api/study/flashcards"],
    ];
    for (const [method, url] of guarded) {
      const res = await fetch(`${base}${url}`, {
        method,
        headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "cross-site" },
        ...(method === "POST" ? { body: "{}" } : {}),
      });
      assert.equal(res.status, 403, `${method} ${url} deveria bloquear cross-site com 403`);
    }

    // Loopback legítimo continua funcionando em GET /api/logs
    const logsLocal = await fetch(`${base}/api/logs`);
    assert.equal(logsLocal.status, 200);
  } finally {
    await new Promise((r) => server.close(r));
  }
});
