const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const state = require("../server/state");
const { resolveSafeRelPath, fileWithinLibrary, isAppDirRel } = require("../server/core/paths");
const { writeFileAtomic, writeFileAtomicSync } = require("../server/core/fs-atomic");

test("resolveSafeRelPath rejects null bytes", () => {
  const tmp = path.join(os.tmpdir(), "lp-paths-null-test");
  assert.equal(resolveSafeRelPath("curso/aula\0.mp4", tmp), null);
  assert.equal(resolveSafeRelPath("\0foo.mp4", tmp), null);
  assert.equal(resolveSafeRelPath("a/b\u0000c", tmp), null);
  const ok = resolveSafeRelPath("curso/aula.mp4", tmp);
  assert.ok(ok && ok.rel === "curso/aula.mp4");
});

test("fileWithinLibrary rejects symlink pointing into APP_DIR/DATA_DIR when ROOT contains APP_DIR", async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "lp-win-lib-"));
  const origAppDir = state.APP_DIR;
  const origDataDir = state.DATA_DIR;
  const origRoot = state.ROOT;
  try {
    const appDir = path.join(base, "_LocalPlayer");
    const dataDir = path.join(appDir, "data");
    const courseDir = path.join(base, "Course");
    await fs.mkdir(dataDir, { recursive: true });
    await fs.mkdir(courseDir, { recursive: true });
    const secretFile = path.join(dataDir, "ai-config.json");
    await fs.writeFile(secretFile, JSON.stringify({ secret: "dummy" }), "utf8");
    const normalFile = path.join(courseDir, "ok.mp4");
    await fs.writeFile(normalFile, "ok", "utf8");

    state.ROOT = base;
    state.APP_DIR = appDir;
    state.DATA_DIR = dataDir;

    const lib = { id: "default", path: base };
    assert.equal(await fileWithinLibrary(lib, normalFile), true);
    // Direct reference to APP_DIR/DATA_DIR must be rejected by fileWithinLibrary as well
    assert.equal(await fileWithinLibrary(lib, secretFile), false);

    // Lexical bypass check: isAppDirRel on symlink/alias pointing to secretFile
    const linkPath = path.join(courseDir, "alias.txt");
    let linked = false;
    try {
      await fs.symlink(secretFile, linkPath);
      linked = true;
    } catch {
      // Windows without Developer Mode / symlink privilege: skip symlink creation assertion
    }
    if (linked) {
      assert.equal(await fileWithinLibrary(lib, linkPath), false);
    }
    assert.equal(isAppDirRel({ abs: secretFile, rel: "_LocalPlayer/data/ai-config.json" }, lib), true);
  } finally {
    state.APP_DIR = origAppDir;
    state.DATA_DIR = origDataDir;
    state.ROOT = origRoot;
    await fs.rm(base, { recursive: true, force: true });
  }
});

test("writeFileAtomic and writeFileAtomicSync handle concurrent writes without tmp collisions and clean up errors", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "lp-atomic-"));
  try {
    const target = path.join(dir, "state.json");
    // 10 concurrent writes in the same millisecond must all succeed cleanly
    await Promise.all(
      Array.from({ length: 10 }, (_, i) => writeFileAtomic(target, JSON.stringify({ i })))
    );
    const parsed = JSON.parse(await fs.readFile(target, "utf8"));
    assert.equal(typeof parsed.i, "number");
    const entries = await fs.readdir(dir);
    assert.deepEqual(entries, ["state.json"]);

    // Predictable PID.Date.now() tmp file pre-created must NOT be overwritten/followed
    const now = Date.now();
    const origNow = Date.now;
    const predictable = `${target}.${process.pid}.${now}.tmp`;
    await fs.writeFile(predictable, "KEEP_ME", "utf8");
    Date.now = () => now;
    try {
      await writeFileAtomic(target, JSON.stringify({ safe: true }));
      assert.equal(await fs.readFile(predictable, "utf8"), "KEEP_ME");
      writeFileAtomicSync(target, JSON.stringify({ sync: true }));
      assert.equal(await fs.readFile(predictable, "utf8"), "KEEP_ME");
    } finally {
      Date.now = origNow;
    }
    assert.deepEqual(JSON.parse(await fs.readFile(target, "utf8")), { sync: true });
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
