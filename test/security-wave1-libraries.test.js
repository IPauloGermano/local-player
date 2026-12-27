const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const state = require("../server/state");
const {
  isValidLibraryId,
  ensureLibraryDiskId,
  getLibraryById,
  validateLibraryPath,
  setLibraries,
} = require("../server/libraries/registry");

test("isValidLibraryId and ensureLibraryDiskId reject traversal/invalid IDs", async () => {
  assert.equal(isValidLibraryId("../../evil"), false);
  assert.equal(isValidLibraryId("a/b"), false);
  assert.equal(isValidLibraryId("a\\b"), false);
  assert.equal(isValidLibraryId("a\0b"), false);
  assert.equal(isValidLibraryId(".."), false);
  assert.equal(isValidLibraryId("valid-lib_123"), true);

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "lp-libid-"));
  try {
    const metaDir = path.join(dir, ".courseplayer");
    await fs.mkdir(metaDir, { recursive: true });
    await fs.writeFile(path.join(metaDir, "library.json"), JSON.stringify({ id: "../../escaped" }), "utf8");
    const id = await ensureLibraryDiskId(dir, "safe-fallback-id", "Test");
    assert.equal(id, "safe-fallback-id");
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test("getLibraryById hides disabled libraries by default unless includeDisabled is set", () => {
  const orig = state.librariesCache;
  try {
    setLibraries([
      { id: "default", name: "Default", path: "/tmp/def", enabled: true, isDefault: true },
      { id: "disabled-lib", name: "Off", path: "/tmp/off", enabled: false, isDefault: false },
    ]);
    assert.equal(getLibraryById("disabled-lib"), null);
    assert.ok(getLibraryById("disabled-lib", { includeDisabled: true }));
    assert.ok(getLibraryById("default"));
  } finally {
    setLibraries(orig);
  }
});

test("validateLibraryPath rejects parent directories containing APP_DIR or DATA_DIR", async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "lp-val-parent-"));
  const origApp = state.APP_DIR;
  const origData = state.DATA_DIR;
  const origLibs = state.librariesCache;
  try {
    const appDir = path.join(base, "sub", "app");
    const dataDir = path.join(base, "external-data");
    await fs.mkdir(appDir, { recursive: true });
    await fs.mkdir(dataDir, { recursive: true });
    state.APP_DIR = appDir;
    state.DATA_DIR = dataDir;
    setLibraries([]);

    const resBase = await validateLibraryPath(base);
    assert.equal(resBase.ok, false);
    const resSub = await validateLibraryPath(path.join(base, "sub"));
    assert.equal(resSub.ok, false);
  } finally {
    state.APP_DIR = origApp;
    state.DATA_DIR = origData;
    setLibraries(origLibs);
    await fs.rm(base, { recursive: true, force: true });
  }
});
