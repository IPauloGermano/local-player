const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const fsSync = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { buildVersionedIndexHtml, createIndexHtmlRenderer } = require("../server/core/static-version");

test("PWA manifest.webmanifest is valid and linked from public/index.html", () => {
  const manifestPath = path.join(__dirname, "..", "public", "manifest.webmanifest");
  const indexHtml = fsSync.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");
  const manifest = JSON.parse(fsSync.readFileSync(manifestPath, "utf8"));

  assert.equal(manifest.name, "Local Player");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.theme_color, "#0a0c12");
  assert.equal(manifest.background_color, "#0a0c12");
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
  for (const icon of manifest.icons) {
    const iconFile = path.join(__dirname, "..", "public", icon.src.replace(/^\/+/, ""));
    assert.ok(fsSync.existsSync(iconFile), `icon missing: ${icon.src}`);
  }
  assert.ok(indexHtml.includes('rel="manifest" href="/manifest.webmanifest"'));
  assert.ok(indexHtml.includes('name="theme-color" content="#0a0c12"'));
});

test("buildVersionedIndexHtml injects package version + asset mtime and replaces manual ?v=", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "lp-cachebust-"));
  try {
    const cssPath = path.join(dir, "styles.css");
    const jsPath = path.join(dir, "app.js");
    const htmlPath = path.join(dir, "index.html");
    await fs.writeFile(cssPath, "body{}", "utf8");
    await fs.writeFile(jsPath, "console.log(1);", "utf8");
    const rawHtml = [
      '<link rel="stylesheet" href="/styles.css?v=1.0.21" />',
      '<script src="/app.js?v=1.0.22"></script>',
      '<link rel="stylesheet" href="https://cdn.example.com/ext.css" />',
    ].join("\n");
    await fs.writeFile(htmlPath, rawHtml, "utf8");

    const v1 = buildVersionedIndexHtml(rawHtml, dir, "1.0.14");
    assert.match(v1, /href="\/styles\.css\?v=1\.0\.14-[0-9a-z]+"/);
    assert.match(v1, /src="\/app\.js\?v=1\.0\.14-[0-9a-z]+"/);
    assert.ok(!v1.includes("1.0.21"));
    assert.ok(!v1.includes("1.0.22"));
    assert.ok(v1.includes('href="https://cdn.example.com/ext.css"'));

    // Touch app.js mtime forward and confirm cache-bust token changes
    const future = new Date(Date.now() + 5000);
    await fs.utimes(jsPath, future, future);
    const v2 = buildVersionedIndexHtml(rawHtml, dir, "1.0.14");
    assert.notEqual(v1, v2);

    const render = createIndexHtmlRenderer(dir, "1.0.14", 0);
    assert.equal(render(), v2);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test("buildLessonTutorContext reuses cache across queries and invalidates on subtitle mtime change", async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "lp-tutor-ctx-cache-"));
  const dataDir = path.join(base, "data");
  const libDir = path.join(base, "lib");
  const courseDir = path.join(libDir, "CursoA");
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(courseDir, { recursive: true });

  const hadDataEnv = Object.prototype.hasOwnProperty.call(process.env, "LP_DATA_DIR");
  const prevDataEnv = process.env.LP_DATA_DIR;
  process.env.LP_DATA_DIR = dataDir;

  const statePath = require.resolve("../server/state");
  const ctxPath = require.resolve("../server/tutor/context");
  const savedState = require.cache[statePath];
  const savedCtx = require.cache[ctxPath];
  delete require.cache[statePath];
  delete require.cache[ctxPath];

  try {
    const state = require("../server/state");
    const { buildLessonTutorContext, tutorContextCache } = require("../server/tutor/context");
    const videoRel = "CursoA/01.mp4";
    const videoAbs = path.join(courseDir, "01.mp4");
    const subAbs = path.join(courseDir, "01.vtt");
    await fs.writeFile(videoAbs, "fake-video", "utf8");
    await fs.writeFile(subAbs, "WEBVTT\n\n00:00:00.000 --> 00:00:05.000\nOla mundo teste inicial\n", "utf8");

    const lib = { id: "lib-cache-test", name: "Test", path: libDir };
    const courseNode = { type: "folder", name: "CursoA", path: "CursoA", children: [{ type: "video", name: "01.mp4", path: videoRel }] };
    const videoNode = courseNode.children[0];
    state.treeCaches.set(lib.id, { tree: { type: "folder", name: "", path: "", children: [courseNode] } });
    const cfg = { tutor: { includeTranscription: true, includeMaterials: true } };

    tutorContextCache.clear();
    const first = await buildLessonTutorContext(lib, videoRel, videoNode, courseNode, cfg, false, "pergunta um");
    assert.equal(first.hasTranscription, true);
    assert.ok(first.contextText.includes("Ola mundo teste inicial"));

    const second = await buildLessonTutorContext(lib, videoRel, videoNode, courseNode, cfg, false, "pergunta dois totalmente diferente");
    assert.equal(second, first, "same reference should be returned from cache across queries when no materials");

    // Modify subtitle content & bump mtime -> cache must invalidate
    await fs.writeFile(subAbs, "WEBVTT\n\n00:00:00.000 --> 00:00:05.000\nLegenda atualizada depois\n", "utf8");
    const future = new Date(Date.now() + 3000);
    await fs.utimes(subAbs, future, future);

    const third = await buildLessonTutorContext(lib, videoRel, videoNode, courseNode, cfg, false, "pergunta dois totalmente diferente");
    assert.notEqual(third, first);
    assert.ok(third.contextText.includes("Legenda atualizada depois"));
  } finally {
    if (hadDataEnv) process.env.LP_DATA_DIR = prevDataEnv;
    else delete process.env.LP_DATA_DIR;
    if (savedState) require.cache[statePath] = savedState;
    else delete require.cache[statePath];
    if (savedCtx) require.cache[ctxPath] = savedCtx;
    else delete require.cache[ctxPath];
    await fs.rm(base, { recursive: true, force: true });
  }
});

test("progress save log is gated behind LP_DEBUG_PROGRESS=1", () => {
  const src = fsSync.readFileSync(path.join(__dirname, "..", "server", "progress", "routes.js"), "utf8");
  assert.match(src, /if\s*\(\s*process\.env\.LP_DEBUG_PROGRESS\s*===\s*"1"\s*\)\s*\{\s*console\.log\(`\[PROGRESS\] save:/);
});
