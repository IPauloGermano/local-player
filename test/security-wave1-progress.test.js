const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const statePath = require.resolve("../server/state");
const registryPath = require.resolve("../server/libraries/registry");
const storePath = require.resolve("../server/progress/store");
const { readLibraryProgress } = require("../server/progress/store");

function loadIsolatedStore(dataDir) {
  const hadEnv = Object.prototype.hasOwnProperty.call(process.env, "LP_DATA_DIR");
  const prevEnv = process.env.LP_DATA_DIR;
  const prevCache = new Map([
    [statePath, require.cache[statePath]],
    [registryPath, require.cache[registryPath]],
    [storePath, require.cache[storePath]],
  ]);

  process.env.LP_DATA_DIR = dataDir;
  delete require.cache[statePath];
  delete require.cache[registryPath];
  delete require.cache[storePath];

  const state = require("../server/state");
  const { setLibraries } = require("../server/libraries/registry");
  const { readProgress, updateProgress } = require("../server/progress/store");

  return {
    state,
    setLibraries,
    readProgress,
    updateProgress,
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

test("readProgress filters non-progress schema objects from portable progress.json", async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "lp-prog-schema-"));
  const dataDir = path.join(base, "data");
  const libDir = path.join(base, "lib");
  const metaDir = path.join(libDir, ".courseplayer");
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(metaDir, { recursive: true });
  const iso = loadIsolatedStore(dataDir);
  try {
    // Inject fake ai-config-shaped object into .courseplayer/progress.json
    await fs.writeFile(
      path.join(metaDir, "progress.json"),
      JSON.stringify({
        llm: { providers: [{ id: "p1", apiKey: "sk-SECRET-SENTINEL" }] },
        "Course/01.mp4": { position: 12, duration: 100, completed: false, updatedAt: Date.now() },
      }),
      "utf8"
    );

    iso.setLibraries([{ id: "lib-a", name: "A", path: libDir, enabled: true, isDefault: true }]);

    const prog = await iso.readProgress();
    assert.equal(prog["lib-a\0llm"], undefined);
    assert.ok(prog["lib-a\0Course/01.mp4"]);
  } finally {
    iso.restore();
    await fs.rm(base, { recursive: true, force: true });
  }
});

test("readLibraryProgress rejects symlinked progress.json escaping library root", async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "lp-prog-sym-"));
  try {
    const outsideDir = path.join(base, "outside");
    const libDir = path.join(base, "lib");
    const metaDir = path.join(libDir, ".courseplayer");
    await fs.mkdir(outsideDir, { recursive: true });
    await fs.mkdir(metaDir, { recursive: true });
    const secretFile = path.join(outsideDir, "ai-config.json");
    await fs.writeFile(
      secretFile,
      JSON.stringify({ "Course/01.mp4": { position: 99, duration: 100, completed: true } }),
      "utf8"
    );
    const linkPath = path.join(metaDir, "progress.json");
    let linked = false;
    try {
      await fs.symlink(secretFile, linkPath);
      linked = true;
    } catch {
      // Skip symlink creation if host lacks symlink privilege
    }
    if (linked) {
      const data = await readLibraryProgress({ id: "lib-sym", name: "Sym", path: libDir });
      assert.deepEqual(data, {});
    }
  } finally {
    await fs.rm(base, { recursive: true, force: true });
  }
});

test("updateProgress with allowShrink throws when portable library progress write fails", async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "lp-prog-clear-"));
  const dataDir = path.join(base, "data");
  const libDir = path.join(base, "lib");
  const metaDir = path.join(libDir, ".courseplayer");
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(metaDir, { recursive: true });
  // Put a directory where progress.json should be so atomic rename fails
  await fs.mkdir(path.join(metaDir, "progress.json"), { recursive: true });

  const iso = loadIsolatedStore(dataDir);
  try {
    await fs.writeFile(
      iso.state.PROGRESS_FILE,
      JSON.stringify({ "lib-fail\0Course/01.mp4": { position: 10, duration: 50, completed: false } }),
      "utf8"
    );
    iso.setLibraries([{ id: "lib-fail", name: "Fail", path: libDir, enabled: true, isDefault: true }]);

    await assert.rejects(
      () =>
        iso.updateProgress(
          (p) => {
            delete p["lib-fail\0Course/01.mp4"];
          },
          { allowShrink: true }
        ),
      /falha ao limpar progresso|EISDIR|EPERM|EACCES/i
    );
  } finally {
    iso.restore();
    await fs.rm(base, { recursive: true, force: true });
  }
});
