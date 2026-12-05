// Testes unitários para detecção e montagem automática de dispositivos removíveis
const test = require("node:test");
const assert = require("node:assert");

const {
  DEVICE_UNAVAILABLE_CODES,
  isDeviceUnavailableCode,
  ensureRemovableDrivesMounted,
} = require("../server/core/device");
const serverModules = require("../server/index");

test("device: isDeviceUnavailableCode identifica códigos reais de hardware/disco indisponível", () => {
  assert.strictEqual(isDeviceUnavailableCode("ENODEV"), true);
  assert.strictEqual(isDeviceUnavailableCode("EIO"), true);
  assert.strictEqual(isDeviceUnavailableCode("ESTALE"), true);
  assert.strictEqual(isDeviceUnavailableCode("ENXIO"), true);
  assert.strictEqual(isDeviceUnavailableCode("EBUSY"), true);
  assert.strictEqual(isDeviceUnavailableCode("ENOTCONN"), true);
  assert.strictEqual(isDeviceUnavailableCode("ENOENT"), true);

  assert.strictEqual(isDeviceUnavailableCode("EACCES"), false);
  assert.strictEqual(isDeviceUnavailableCode("EPERM"), false);
  assert.strictEqual(isDeviceUnavailableCode("EINVAL"), false);
  assert.strictEqual(isDeviceUnavailableCode(null), false);
  assert.strictEqual(isDeviceUnavailableCode(undefined), false);
  assert.strictEqual(isDeviceUnavailableCode(123), false);
});

test("device: server/index exporta funções de dispositivo", () => {
  assert.strictEqual(typeof serverModules.ensureRemovableDrivesMounted, "function");
  assert.strictEqual(typeof serverModules.isDeviceUnavailableCode, "function");
  assert.ok(serverModules.DEVICE_UNAVAILABLE_CODES instanceof Set);
});

test("device: ensureRemovableDrivesMounted executa sem erros e resolve para boolean", async () => {
  const res = await ensureRemovableDrivesMounted();
  assert.strictEqual(typeof res, "boolean");
});

test("system status: consulta bibliotecas habilitadas e diferencia indisponível de vazia", async () => {
  const fsP = require("node:fs/promises");
  const os = require("node:os");
  const path = require("node:path");
  const { startTestServer } = require("./helpers/local-server");

  const dataDir = await fsP.mkdtemp(path.join(os.tmpdir(), "lp-st-data-"));
  const rootDir = await fsP.mkdtemp(path.join(os.tmpdir(), "lp-st-root-"));
  const emptyLibDir = await fsP.mkdtemp(path.join(os.tmpdir(), "lp-st-empty-"));
  const missingLibDir = path.join(os.tmpdir(), "lp-st-missing-" + Date.now());

  try {
    // 1) Biblioteca habilitada existente e VAZIA deve retornar available + empty:true + ready:true
    await fsP.writeFile(
      path.join(dataDir, "libraries.json"),
      JSON.stringify({
        version: 1,
        libraries: [{ id: "default", name: "Empty Lib", path: emptyLibDir, enabled: true, isDefault: true }],
      }),
    );
    let srv = await startTestServer(dataDir, { LP_ROOT_DIR: rootDir, LP_DISABLE_VOLUME_SYNC: "1" });
    try {
      const r1 = await fetch(srv.base + "/api/system/status");
      assert.strictEqual(r1.status, 200);
      const j1 = await r1.json();
      assert.strictEqual(j1.library, "available");
      assert.strictEqual(j1.empty, true);
      assert.strictEqual(j1.ready, true);
      assert.strictEqual(j1.libraries[0].status, "empty");
    } finally {
      await srv.stop();
    }

    // 2) Biblioteca habilitada APAGADA/desconectada (mesmo com LP_ROOT_DIR existente) -> unavailable + ready:false
    await fsP.writeFile(
      path.join(dataDir, "libraries.json"),
      JSON.stringify({
        version: 1,
        libraries: [{ id: "default", name: "Missing USB", path: missingLibDir, enabled: true, isDefault: true }],
      }),
    );
    srv = await startTestServer(dataDir, { LP_ROOT_DIR: rootDir, LP_DISABLE_VOLUME_SYNC: "1" });
    try {
      const r2 = await fetch(srv.base + "/api/system/status");
      assert.strictEqual(r2.status, 200);
      const j2 = await r2.json();
      assert.strictEqual(j2.library, "unavailable");
      assert.strictEqual(j2.ready, false);
      assert.strictEqual(j2.reason, "library-missing");
      assert.strictEqual(j2.libraries[0].status, "unavailable");
    } finally {
      await srv.stop();
    }

    // 3) Biblioteca desabilitada ausente não deve bloquear disponibilidade da biblioteca habilitada não-vazia
    await fsP.writeFile(path.join(emptyLibDir, "Curso.mp4"), "video");
    await fsP.writeFile(
      path.join(dataDir, "libraries.json"),
      JSON.stringify({
        version: 1,
        libraries: [
          { id: "default", name: "Active Lib", path: emptyLibDir, enabled: true, isDefault: true },
          { id: "off-usb", name: "Offline Disabled", path: missingLibDir, enabled: false, isDefault: false },
        ],
      }),
    );
    srv = await startTestServer(dataDir, { LP_ROOT_DIR: rootDir, LP_DISABLE_VOLUME_SYNC: "1" });
    try {
      const r3 = await fetch(srv.base + "/api/system/status");
      assert.strictEqual(r3.status, 200);
      const j3 = await r3.json();
      assert.strictEqual(j3.library, "available");
      assert.strictEqual(j3.empty, false);
      assert.strictEqual(j3.ready, true);
      assert.strictEqual(j3.libraries.length, 1);
      assert.strictEqual(j3.libraries[0].status, "available");
      assert.strictEqual(require("node:fs").existsSync(missingLibDir), false, "não deve criar pasta fantasma em biblioteca desconectada");
    } finally {
      await srv.stop();
    }
  } finally {
    await fsP.rm(dataDir, { recursive: true, force: true });
    await fsP.rm(rootDir, { recursive: true, force: true });
    await fsP.rm(emptyLibDir, { recursive: true, force: true });
    await fsP.rm(missingLibDir, { recursive: true, force: true });
  }
});
