const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const statePath = require.resolve("../server/state");
const pathsPath = require.resolve("../server/core/paths");
const registryPath = require.resolve("../server/libraries/registry");
const state = require("../server/state");
const {
  isValidLibraryId,
  ensureLibraryDiskId,
  getLibraryById,
  setLibraries,
} = require("../server/libraries/registry");

function loadIsolatedRegistry(dataDir) {
  const hadEnv = Object.prototype.hasOwnProperty.call(process.env, "LP_DATA_DIR");
  const prevEnv = process.env.LP_DATA_DIR;
  const prevCache = new Map([
    [statePath, require.cache[statePath]],
    [pathsPath, require.cache[pathsPath]],
    [registryPath, require.cache[registryPath]],
  ]);

  process.env.LP_DATA_DIR = dataDir;
  delete require.cache[statePath];
  delete require.cache[pathsPath];
  delete require.cache[registryPath];

  const isoState = require("../server/state");
  const isoRegistry = require("../server/libraries/registry");

  return {
    state: isoState,
    validateLibraryPath: isoRegistry.validateLibraryPath,
    setLibraries: isoRegistry.setLibraries,
    restore() {
      if (hadEnv) process.env.LP_DATA_DIR = prevEnv;
      else delete process.env.LP_DATA_DIR;
      for (const [key, entry] of prevCache.entries()) {
        if (entry) require.cache[key] = entry;
        else delete require.cache[key];
      }
    },
  };
}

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
  const appDir = path.join(base, "sub", "app");
  const dataDir = path.join(base, "external-data");
  await fs.mkdir(appDir, { recursive: true });
  await fs.mkdir(dataDir, { recursive: true });
  const iso = loadIsolatedRegistry(dataDir);
  const origApp = iso.state.APP_DIR;
  try {
    iso.state.APP_DIR = appDir;
    iso.setLibraries([]);

    const resBase = await iso.validateLibraryPath(base);
    assert.equal(resBase.ok, false);
    const resSub = await iso.validateLibraryPath(path.join(base, "sub"));
    assert.equal(resSub.ok, false);
  } finally {
    iso.state.APP_DIR = origApp;
    iso.restore();
    await fs.rm(base, { recursive: true, force: true });
  }
});
