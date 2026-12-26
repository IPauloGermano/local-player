"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const SERVER_JS = path.resolve(__dirname, "..", "server.js");

function runInChild(scriptBody, { env = {}, timeoutMs = 8000 } = {}) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const child = spawn(process.execPath, ["-e", scriptBody], {
      cwd: path.resolve(__dirname, ".."),
      env: { ...process.env, ...env },
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      try { child.kill("SIGKILL"); } catch {}
    }, timeoutMs);

    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });

    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });

    child.on("close", (code, signal) => {
      clearTimeout(timer);
      resolve({
        code,
        signal,
        stdout,
        stderr,
        timedOut,
        elapsedMs: Date.now() - start,
      });
    });
  });
}

function makeExpressStubSource() {
  return `
    const Module = require("node:module");
    const origLoad = Module._load;
    const noop = () => {};
    const noopMw = (req, res, next) => { if (typeof next === "function") next(); };
    const stubExpress = () => ({
      use: noop,
      get: noop,
      post: noop,
      put: noop,
      patch: noop,
      delete: noop,
      listen: () => ({ on: noop, close: (cb) => cb && cb(), address: () => ({ port: 0 }) }),
    });
    stubExpress.json = () => noopMw;
    stubExpress.static = () => noopMw;
    Module._load = function (request, parent, isMain) {
      if (request === "express") return stubExpress;
      return origLoad.apply(this, arguments);
    };
  `;
}

test("uncaughtException: registra erro, executa shutdownNow(1) real e encerra com código 1", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lp-uncaught-real-"));
  try {
    const res = await runInChild(
      `
        ${makeExpressStubSource()}
        require(${JSON.stringify(SERVER_JS)});
        setTimeout(() => {
          throw new Error("boom-real-shutdown");
        }, 20);
      `,
      { env: { LP_DATA_DIR: dir, LP_ROOT_DIR: dir } },
    );

    assert.equal(res.timedOut, false, "Processo não deve ficar pendurado");
    assert.equal(res.code, 1, `Esperado exit code 1, recebeu ${res.code} (stderr: ${res.stderr})`);
    assert.match(res.stderr, /uncaughtException: Error: boom-real-shutdown/);
    assert.match(res.stdout, /\[SHUTDOWN\] encerrando processos e jobs ativos/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("uncaughtException: múltiplas exceções reentrantes não entram em loop nem chamam shutdownNow mais de uma vez", async () => {
  const res = await runInChild(
    `
      ${makeExpressStubSource()}
      const core = require(${JSON.stringify(path.resolve(__dirname, "..", "server", "index.js"))});
      let shutdownCalls = 0;
      core.shutdownNow = (code) => {
        shutdownCalls++;
        console.log("SHUTDOWN_CALL:" + shutdownCalls + ":" + code);
        setTimeout(() => process.exit(code), 60);
        return Promise.resolve();
      };
      require(${JSON.stringify(SERVER_JS)});
      process.emit("uncaughtException", new Error("first-boom"));
      process.emit("uncaughtException", new Error("second-boom"));
      process.emit("uncaughtException", new Error("third-boom"));
    `,
  );

  assert.equal(res.timedOut, false, "Processo não deve ficar pendurado");
  assert.equal(res.code, 1, `Esperado exit code 1, recebeu ${res.code} (stderr: ${res.stderr})`);
  const calls = res.stdout.match(/SHUTDOWN_CALL:/g) || [];
  assert.equal(calls.length, 1, `shutdownNow deveria ser chamado exatamente 1 vez, saída: ${res.stdout}`);
  assert.match(res.stdout, /SHUTDOWN_CALL:1:1/);
  assert.match(res.stderr, /uncaughtException: Error: first-boom/);
  assert.match(res.stderr, /reentrante/);
});

test("uncaughtException: timeout curto encerra processo com código 1 mesmo se shutdownNow travar", async () => {
  const res = await runInChild(
    `
      ${makeExpressStubSource()}
      const core = require(${JSON.stringify(path.resolve(__dirname, "..", "server", "index.js"))});
      core.shutdownNow = () => new Promise(() => {});
      require(${JSON.stringify(SERVER_JS)});
      setTimeout(() => {
        throw new Error("boom-hanging-shutdown");
      }, 20);
    `,
    { timeoutMs: 8000 },
  );

  assert.equal(res.timedOut, false, "Timeout de segurança deve encerrar antes do kill do teste");
  assert.equal(res.code, 1, `Esperado exit code 1, recebeu ${res.code} (stderr: ${res.stderr})`);
  assert.ok(res.elapsedMs < 6000, `Encerramento deve ser rápido (levou ${res.elapsedMs}ms)`);
  assert.match(res.stderr, /uncaughtException: Error: boom-hanging-shutdown/);
});

test("uncaughtException: erro síncrono dentro de shutdownNow não entra em loop e encerra com código 1", async () => {
  const res = await runInChild(
    `
      ${makeExpressStubSource()}
      const core = require(${JSON.stringify(path.resolve(__dirname, "..", "server", "index.js"))});
      core.shutdownNow = () => {
        throw new Error("shutdown-sync-fail");
      };
      require(${JSON.stringify(SERVER_JS)});
      setTimeout(() => {
        throw new Error("boom-sync-shutdown-fail");
      }, 20);
    `,
  );

  assert.equal(res.timedOut, false, "Processo não deve ficar pendurado");
  assert.equal(res.code, 1, `Esperado exit code 1, recebeu ${res.code} (stderr: ${res.stderr})`);
  assert.match(res.stderr, /uncaughtException: Error: boom-sync-shutdown-fail/);
  assert.match(res.stderr, /uncaughtException shutdown error: Error: shutdown-sync-fail/);
});
