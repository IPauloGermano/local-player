const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { ACTIVE_EXT } = require("../server/core/scan");
const { verifyCsrfAndSafeOrigin } = require("../server/core/security");

const REPO = path.resolve(__dirname, "..");

test("ACTIVE_EXT blocks newly added active markup extensions", () => {
  for (const ext of [".shtml", ".shtm", ".xht", ".svgz", ".xsl", ".xslt", ".mathml", ".mml", ".atom", ".rdf", ".rss", ".wml", ".htc"]) {
    assert.equal(ACTIVE_EXT.has(ext), true, `missing ${ext}`);
  }
});

test("verifyCsrfAndSafeOrigin blocks same-site Sec-Fetch-Site", () => {
  const res = verifyCsrfAndSafeOrigin({
    headers: { host: "127.0.0.1:4173", "sec-fetch-site": "same-site" },
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 403);
  const ok = verifyCsrfAndSafeOrigin({
    headers: { host: "127.0.0.1:4173", "sec-fetch-site": "same-origin" },
  });
  assert.equal(ok.ok, true);
});

test("build-appimage.yml has no raw github.event expression interpolation in run blocks", () => {
  const yml = fs.readFileSync(path.join(REPO, ".github", "workflows", "build-appimage.yml"), "utf8");
  assert.equal(/TAG="\$\{\{\s*github\.event/.test(yml), false);
  assert.equal(/persist-credentials:\s*false/.test(yml), true);
  assert.equal(/npm run check/.test(yml), true);
  assert.equal(/npm test/.test(yml), true);
});

test("settings.js escapes p.id and scope.js does not auto-embed raw LLM YouTube URLs", () => {
  const settings = fs.readFileSync(path.join(REPO, "public", "js", "settings.js"), "utf8");
  assert.equal(settings.includes('id="ai-test-${p.id}"'), false);
  assert.equal(settings.includes('id="ai-test-${safeId}"'), true);

  const scope = fs.readFileSync(path.join(REPO, "public", "scope.js"), "utf8");
  assert.equal(scope.includes('blocks.push(buildVideoEmbedCardHtml({ id, url, title: label'), false);
});

test("electron-main.js requires .portable marker, IPC token, and sanitized will-download path", () => {
  const em = fs.readFileSync(path.join(REPO, "electron-main.js"), "utf8");
  assert.equal(em.includes("LP_DESKTOP_TOKEN"), true);
  assert.equal(em.includes('msg.type === "server-ready" && msg.token === desktopToken'), true);
  assert.equal(em.includes("path.basename(rawName"), true);
  assert.equal(em.includes("!targetPath.startsWith(downloadsDir + path.sep)"), true);
});

test("shortcuts.js escapes desktop Exec arguments", () => {
  const sc = fs.readFileSync(path.join(REPO, "server", "system", "shortcuts.js"), "utf8");
  assert.equal(sc.includes("escapeDesktopExecArg"), true);
  assert.equal(sc.includes('.replace(/%/g, "%%")'), true);
});
