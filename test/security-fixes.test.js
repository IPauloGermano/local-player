"use strict";

const test = require("node:test");
const assert = require("node:assert");
const fsSync = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

const {
  isPrivateIp,
  validateSafeUrl,
  verifyCsrfAndSafeOrigin,
  isLocalRequest,
  sanitizeDisplayPath,
  refreshHeavyMax,
  heavySlots,
  recordActivity,
  isSystemBusy,
  checkIdleStatus,
  getIdleTimeoutMinutes,
  setIdleTimeoutMinutes,
  lastActivityAt,
  setLastActivityAt,
} = require("../server");

const SERVER = path.join(__dirname, "..", "server.js");

function tmpDir(prefix) {
  return fsSync.mkdtempSync(path.join(os.tmpdir(), prefix));
}

async function startServer(dataDir) {
  const basePort = 35000 + Math.floor(Math.random() * 10000);
  for (let attempt = 0; attempt < 5; attempt++) {
    const p = basePort + attempt * 11;
    const proc = spawn(process.execPath, [SERVER], {
      env: {
        ...process.env,
        LP_DATA_DIR: dataDir,
        LP_ROOT_DIR: dataDir,
        LP_DISABLE_VOLUME_SYNC: "1",
        PORT: String(p),
        HOST: "127.0.0.1",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    let errOut = "";
    proc.stdout.on("data", (d) => (out += d));
    proc.stderr.on("data", (d) => (errOut += d));
    const ready = await new Promise((resolve) => {
      const t0 = Date.now();
      const poll = () => {
        if (proc.exitCode !== null) return resolve(false);
        if (out.includes("Local Player rodando em")) return resolve(true);
        if (Date.now() - t0 > 4000) return resolve(false);
        setTimeout(poll, 40);
      };
      poll();
    });
    if (ready) {
      return {
        base: `http://127.0.0.1:${p}`,
        proc,
        dataDir,
        stop: async () => {
          proc.kill("SIGTERM");
          await new Promise((r) => proc.on("exit", r));
        },
      };
    }
    try { proc.kill("SIGKILL"); } catch {}
  }
  throw new Error("Falha ao subir servidor de teste para security-fixes");
}

// ---------------------------------------------------------------------------
// 1. SSRF & IP / URL Validation Tests
// ---------------------------------------------------------------------------
test("Segurança Anti-SSRF: detecção de IPv4 e IPv6 privados/especiais (isPrivateIp)", () => {
  // IPv4 Loopback & Special
  assert.strictEqual(isPrivateIp("127.0.0.1"), true);
  assert.strictEqual(isPrivateIp("127.255.255.255"), true);
  assert.strictEqual(isPrivateIp("0.0.0.0"), true);
  assert.strictEqual(isPrivateIp("255.255.255.255"), true);

  // RFC 1918 Private ranges
  assert.strictEqual(isPrivateIp("10.0.0.1"), true);
  assert.strictEqual(isPrivateIp("10.255.255.255"), true);
  assert.strictEqual(isPrivateIp("172.16.0.1"), true);
  assert.strictEqual(isPrivateIp("172.31.255.255"), true);
  assert.strictEqual(isPrivateIp("192.168.0.1"), true);
  assert.strictEqual(isPrivateIp("192.168.255.255"), true);

  // Cloud metadata / Link-local
  assert.strictEqual(isPrivateIp("169.254.169.254"), true);
  assert.strictEqual(isPrivateIp("169.254.1.1"), true);

  // CGNAT (100.64.0.0/10)
  assert.strictEqual(isPrivateIp("100.64.0.1"), true);
  assert.strictEqual(isPrivateIp("100.127.255.254"), true);
  assert.strictEqual(isPrivateIp("100.63.255.255"), false); // fora do range CGNAT
  assert.strictEqual(isPrivateIp("100.128.0.0"), false); // fora do range CGNAT

  // IPv6 Loopback & Unique Local & Link-local
  assert.strictEqual(isPrivateIp("::1"), true);
  assert.strictEqual(isPrivateIp("::"), true);
  assert.strictEqual(isPrivateIp("fc00::1"), true);
  assert.strictEqual(isPrivateIp("fd12:3456:789a::1"), true);
  assert.strictEqual(isPrivateIp("fe80::1"), true);

  // IPv4-mapped IPv6
  assert.strictEqual(isPrivateIp("::ffff:127.0.0.1"), true);
  assert.strictEqual(isPrivateIp("::ffff:10.1.2.3"), true);
  assert.strictEqual(isPrivateIp("::ffff:192.168.1.1"), true);
  assert.strictEqual(isPrivateIp("::ffff:169.254.169.254"), true);
  assert.strictEqual(isPrivateIp("::ffff:100.64.0.1"), true);
  // IPv4-mapped IPv6 em notação hexadecimal (::ffff:7f00:1 = 127.0.0.1)
  assert.strictEqual(isPrivateIp("::ffff:7f00:1"), true);
  assert.strictEqual(isPrivateIp("::ffff:c0a8:1"), true); // 192.168.0.1

  // 6to4 tunneling (2002::/16) embedding private IPv4
  assert.strictEqual(isPrivateIp("2002:7f00:0001::"), true); // 127.0.0.1
  assert.strictEqual(isPrivateIp("2002:0a00:0001::"), true); // 10.0.0.1

  // Public IPs
  assert.strictEqual(isPrivateIp("8.8.8.8"), false);
  assert.strictEqual(isPrivateIp("1.1.1.1"), false);
  assert.strictEqual(isPrivateIp("2607:f8b0:4005:805::200e"), false);
});

test("Segurança Anti-SSRF: validação de esquemas e portas (validateSafeUrl)", async () => {
  // Protocolos perigosos
  let res = await validateSafeUrl("ftp://example.com");
  assert.strictEqual(res.ok, false);
  assert.match(res.error, /apenas http/i);

  res = await validateSafeUrl("file:///etc/passwd");
  assert.strictEqual(res.ok, false);
  assert.match(res.error, /apenas http/i);

  res = await validateSafeUrl("gopher://127.0.0.1");
  assert.strictEqual(res.ok, false);
  assert.match(res.error, /apenas http/i);

  // Portas não-web perigosas
  res = await validateSafeUrl("http://example.com:22");
  assert.strictEqual(res.ok, false);
  assert.match(res.error, /porta.*não permitida/i);

  res = await validateSafeUrl("http://example.com:25");
  assert.strictEqual(res.ok, false);
  assert.match(res.error, /porta.*não permitida/i);

  res = await validateSafeUrl("http://example.com:6379");
  assert.strictEqual(res.ok, false);
  assert.match(res.error, /porta.*não permitida/i);

  res = await validateSafeUrl("http://example.com:11211");
  assert.strictEqual(res.ok, false);
  assert.match(res.error, /porta.*não permitida/i);

  // Loopback / hosts internos
  res = await validateSafeUrl("http://localhost");
  assert.strictEqual(res.ok, false);
  assert.match(res.error, /SSRF/i);

  res = await validateSafeUrl("http://127.0.0.1");
  assert.strictEqual(res.ok, false);
  assert.match(res.error, /SSRF/i);

  res = await validateSafeUrl("http://[::1]");
  assert.strictEqual(res.ok, false);
  assert.match(res.error, /SSRF/i);

  res = await validateSafeUrl("http://app.internal");
  assert.strictEqual(res.ok, false);
  assert.match(res.error, /SSRF/i);

  res = await validateSafeUrl("http://router.local");
  assert.strictEqual(res.ok, false);
  assert.match(res.error, /SSRF/i);
});

// ---------------------------------------------------------------------------
// 2. CSRF & Safe Origin Tests
// ---------------------------------------------------------------------------
test("Segurança CSRF: isLocalRequest e verifyCsrfAndSafeOrigin", () => {
  // isLocalRequest
  assert.strictEqual(isLocalRequest({ socket: { remoteAddress: "127.0.0.1" } }), true);
  assert.strictEqual(isLocalRequest({ socket: { remoteAddress: "::1" } }), true);
  assert.strictEqual(isLocalRequest({ socket: { remoteAddress: "::ffff:127.0.0.1" } }), true);
  assert.strictEqual(isLocalRequest({ socket: { remoteAddress: "192.168.1.100" } }), false);
  assert.strictEqual(isLocalRequest({ socket: { remoteAddress: "10.0.0.2" } }), false);

  // verifyCsrfAndSafeOrigin
  // Cross-site via Sec-Fetch-Site deve falhar
  const crossSiteRes = verifyCsrfAndSafeOrigin({
    headers: { "sec-fetch-site": "cross-site" },
  });
  assert.strictEqual(crossSiteRes.ok, false);
  assert.strictEqual(crossSiteRes.status, 403);

  // Origin malicioso divergente do Host
  const evilOriginRes = verifyCsrfAndSafeOrigin({
    headers: {
      host: "localhost:4173",
      origin: "http://malicious-site.com",
    },
  });
  assert.strictEqual(evilOriginRes.ok, false);
  assert.strictEqual(evilOriginRes.status, 403);

  // Same-origin válido via Sec-Fetch-Site
  const sameOriginRes = verifyCsrfAndSafeOrigin({
    headers: {
      "sec-fetch-site": "same-origin",
    },
  });
  assert.strictEqual(sameOriginRes.ok, true);

  // Same-site bloqueado (outro serviço em porta diferente no mesmo host/domínio)
  const sameSiteRes = verifyCsrfAndSafeOrigin({
    headers: {
      "sec-fetch-site": "same-site",
    },
  });
  assert.strictEqual(sameSiteRes.ok, false);
  assert.strictEqual(sameSiteRes.status, 403);

  // Origin correspondente ao Host
  const validOriginRes = verifyCsrfAndSafeOrigin({
    headers: {
      host: "127.0.0.1:4173",
      origin: "http://127.0.0.1:4173",
    },
  });
  assert.strictEqual(validOriginRes.ok, true);
});

test("Segurança DNS rebinding: Host precisa ser loopback, IP literal ou HOST configurado", () => {
  const check = (host, extra = {}) =>
    verifyCsrfAndSafeOrigin({ headers: { host, ...extra } });

  // Rebinding: domínio externo resolvendo para 127.0.0.1 — Host == Origin.
  const rebind = check("evil.example.com:4173", {
    origin: "http://evil.example.com:4173",
    "sec-fetch-site": "same-origin",
  });
  assert.strictEqual(rebind.ok, false);
  assert.strictEqual(rebind.status, 403);
  assert.strictEqual(check("localhost.evil.com:4173").ok, false);
  assert.strictEqual(check("127.0.0.1.nip.io:4173").ok, false);

  // Hosts legítimos.
  assert.strictEqual(check("localhost:4173").ok, true);
  assert.strictEqual(check("LOCALHOST:4173").ok, true);
  assert.strictEqual(check("127.0.0.1:4173").ok, true);
  assert.strictEqual(check("[::1]:4173").ok, true);
  assert.strictEqual(check("192.168.1.50:4173").ok, true); // LAN via IP literal
  assert.strictEqual(check("localhost").ok, true);

  // HOST configurado explicitamente (ex.: HOST=meu-pc.local) é permitido.
  const prev = process.env.HOST;
  process.env.HOST = "meu-pc.local";
  try {
    assert.strictEqual(check("meu-pc.local:4173").ok, true);
  } finally {
    if (prev === undefined) delete process.env.HOST;
    else process.env.HOST = prev;
  }
});

// ---------------------------------------------------------------------------
// 3. Path Sanitization & Display Tests
// ---------------------------------------------------------------------------
test("Segurança: sanitização de caminhos do sistema (sanitizeDisplayPath)", () => {
  const home = os.homedir();
  const samplePath = path.join(home, "Cursos", "NodeJS");
  const sanitized = sanitizeDisplayPath(samplePath);
  assert.ok(sanitized.startsWith("~"), "Deve substituir home por ~");
  assert.ok(!sanitized.includes(home), "Não deve expor o caminho absoluto completo da home");

  assert.strictEqual(sanitizeDisplayPath(null), "");
  assert.strictEqual(sanitizeDisplayPath(""), "");
});

// ---------------------------------------------------------------------------
// 4. Heavy Slot / Concurrency Drainage
// ---------------------------------------------------------------------------
test("Concorrência: refreshHeavyMax drena imediatamente garçons na fila", () => {
  const origUsed = heavySlots.used;
  const origWaiters = [...heavySlots.waiters];

  try {
    heavySlots.used = 1;
    heavySlots.waiters = [];

    let notified1 = false;
    let notified2 = false;

    heavySlots.waiters.push(() => { notified1 = true; });
    heavySlots.waiters.push(() => { notified2 = true; });

    // Libera um slot e chama refreshHeavyMax
    heavySlots.used = 0;
    refreshHeavyMax(1);

    assert.strictEqual(notified1, true, "Primeiro waiter deve ser acordado");
    assert.strictEqual(heavySlots.used, 1, "Slot deve ser ocupado pelo waiter acordado");
  } finally {
    heavySlots.used = origUsed;
    heavySlots.waiters = origWaiters;
  }
});

// ---------------------------------------------------------------------------
// 5. Integração HTTP: CSRF, Clear de Progresso, Transcode e Directory 404
// ---------------------------------------------------------------------------
test("Integração HTTP: proteção CSRF e validações em endpoints destrutivos", async () => {
  const srv = await startServer(tmpDir("lp-sec-http-"));
  try {
    // 1. POST /api/progress/clear com {} deve retornar 400 Bad Request
    const resEmpty = await fetch(`${srv.base}/api/progress/clear`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.strictEqual(resEmpty.status, 400, "Corpo vazio deve retornar 400");
    const jsonEmpty = await resEmpty.json();
    assert.ok(jsonEmpty.error.includes("ambíguo") || jsonEmpty.error.includes("all: true"));

    // 2. POST /api/progress/clear com Sec-Fetch-Site: cross-site deve retornar 403 Forbidden
    const resCross = await fetch(`${srv.base}/api/progress/clear`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "cross-site",
      },
      body: JSON.stringify({ all: true }),
    });
    assert.strictEqual(resCross.status, 403, "Cross-site request deve retornar 403");

    // 3. POST /api/progress/clear com Origin malicioso deve retornar 403 Forbidden
    const resEvil = await fetch(`${srv.base}/api/progress/clear`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": "http://evil-attacker.com",
      },
      body: JSON.stringify({ all: true }),
    });
    assert.strictEqual(resEvil.status, 403, "Origin falso deve retornar 403");

    // 4. POST /api/progress/clear com { all: true } e same-origin deve retornar 200
    const resOk = await fetch(`${srv.base}/api/progress/clear`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "same-origin",
      },
      body: JSON.stringify({ all: true }),
    });
    assert.strictEqual(resOk.status, 200, "Same-origin com all: true deve retornar 200");

    // 4b. POST /api/ai/config cross-site deve retornar 403
    const resAiConfigCross = await fetch(`${srv.base}/api/ai/config`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "cross-site",
      },
      body: JSON.stringify({ advanced: { maxConcurrentAiJobs: 4 } }),
    });
    assert.strictEqual(resAiConfigCross.status, 403, "AI config cross-site deve retornar 403");

    // 4c. POST /api/libraries cross-site deve retornar 403
    const resLibCross = await fetch(`${srv.base}/api/libraries`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "cross-site",
      },
      body: JSON.stringify({ path: "/tmp" }),
    });
    assert.strictEqual(resLibCross.status, 403, "Libraries cross-site deve retornar 403");

    // 4d. POST /api/progress cross-site deve retornar 403
    const resProgCross = await fetch(`${srv.base}/api/progress`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "cross-site",
      },
      body: JSON.stringify({ path: "test.mp4", position: 10, duration: 100 }),
    });
    assert.strictEqual(resProgCross.status, 403, "Progress cross-site deve retornar 403");

    // 5. POST /api/transcode/clear com cross-site deve retornar 403
    const resTranscodeCross = await fetch(`${srv.base}/api/transcode/clear`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "cross-site",
      },
      body: JSON.stringify({ confirm: true }),
    });
    assert.strictEqual(resTranscodeCross.status, 403, "Transcode clear cross-site deve retornar 403");

    // 6. POST /api/ai/llm/test com loopback/ip privado deve retornar 400
    const resLlmTest = await fetch(`${srv.base}/api/ai/llm/test`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "same-origin",
      },
      body: JSON.stringify({
        provider: "custom",
        customEndpoint: "http://127.0.0.1:22",
      }),
    });
    assert.strictEqual(resLlmTest.status, 400, "Endpoint privado em test deve retornar 400");
    const jsonLlm = await resLlmTest.json();
    assert.ok(jsonLlm.error, "Deve conter mensagem de erro de SSRF / porta / validação");

    // 7. GET /media em pasta (diretório) deve responder 404 sem erro 500/EISDIR
    const resMediaDir = await fetch(`${srv.base}/media/`);
    assert.strictEqual(resMediaDir.status, 404, "Acesso a diretório em /media deve ser 404");

    // 8. GET /api/libraries não deve expor caminho absoluto da biblioteca padrão
    const resLibs = await fetch(`${srv.base}/api/libraries`);
    assert.strictEqual(resLibs.status, 200);
    const dataLibs = await resLibs.json();
    const defaultLib = dataLibs.libraries.find((l) => l.isDefault || l.id === "default");
    assert.ok(defaultLib, "Biblioteca padrão deve existir");
    assert.strictEqual(defaultLib.path, null, "Caminho da biblioteca padrão deve ser null");

    // 9. POST /api/system/shortcut cross-site deve retornar 403 Forbidden
    const resShortcutCross = await fetch(`${srv.base}/api/system/shortcut`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "cross-site" },
    });
    assert.strictEqual(resShortcutCross.status, 403, "Atalho cross-site deve ser bloqueado");

    // 10. DELETE /api/system/shortcut cross-site deve retornar 403 Forbidden
    const resShortcutDelCross = await fetch(`${srv.base}/api/system/shortcut`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "cross-site" },
    });
    assert.strictEqual(resShortcutDelCross.status, 403, "Remoção de atalho cross-site deve ser bloqueada");

    // 11. GET /api/system/shortcut deve retornar 200 e informações da plataforma
    const resShortcutStatus = await fetch(`${srv.base}/api/system/shortcut`);
    assert.strictEqual(resShortcutStatus.status, 200);
    const shortcutJson = await resShortcutStatus.json();
    assert.strictEqual(shortcutJson.ok, true);
    assert.ok(typeof shortcutJson.platform === "string");

    // 12. POST /api/system/heartbeat deve responder 200 e atualizar lastActivityAt
    const resHb = await fetch(`${srv.base}/api/system/heartbeat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    assert.strictEqual(resHb.status, 200);
    const hbJson = await resHb.json();
    assert.strictEqual(hbJson.ok, true);
    assert.ok(typeof hbJson.lastActivityAt === "number");
    assert.strictEqual(hbJson.enabled, true);

    // 13. GET /api/system/idle deve retornar status de inatividade e tempo restante
    const resIdle = await fetch(`${srv.base}/api/system/idle`);
    assert.strictEqual(resIdle.status, 200);
    const idleJson = await resIdle.json();
    assert.strictEqual(idleJson.ok, true);
    assert.strictEqual(typeof idleJson.idleTimeoutMinutes, "number");
    assert.strictEqual(idleJson.enabled, true);
    assert.ok(typeof idleJson.idleSecondsRemaining === "number");

    // 14. POST /api/system/idle cross-site deve ser bloqueado por CSRF (403)
    const resIdleCross = await fetch(`${srv.base}/api/system/idle`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "cross-site" },
      body: JSON.stringify({ minutes: 15 }),
    });
    assert.strictEqual(resIdleCross.status, 403, "Configuração de idle cross-site deve retornar 403");

    // 15. POST /api/system/idle com minutos inválidos deve retornar 400
    const resIdleInvalid = await fetch(`${srv.base}/api/system/idle`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "same-origin" },
      body: JSON.stringify({ minutes: -10 }),
    });
    assert.strictEqual(resIdleInvalid.status, 400, "Minutos negativos devem retornar 400");

    // 16. POST /api/system/idle com mesmo-origem válido deve configurar timeout (200)
    const resIdleOk = await fetch(`${srv.base}/api/system/idle`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "same-origin" },
      body: JSON.stringify({ minutes: 45 }),
    });
    assert.strictEqual(resIdleOk.status, 200);
    const okJson = await resIdleOk.json();
    assert.strictEqual(okJson.ok, true);
    assert.strictEqual(okJson.idleTimeoutMinutes, 45);
    assert.strictEqual(okJson.enabled, true);

    // 17. Desativar idle timeout enviando 0
    const resIdleOff = await fetch(`${srv.base}/api/system/idle`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "same-origin" },
      body: JSON.stringify({ minutes: 0 }),
    });
    assert.strictEqual(resIdleOff.status, 200);
    const offJson = await resIdleOff.json();
    assert.strictEqual(offJson.ok, true);
    assert.strictEqual(offJson.idleTimeoutMinutes, 0);
    assert.strictEqual(offJson.enabled, false);
  } finally {
    await srv.stop();
  }
});

// DNS rebinding permite LER respostas (same-origin para o navegador), então o
// Host precisa ser validado em TODA requisição — inclusive GET de leitura.
test("Integração HTTP: Host de domínio externo (DNS rebinding) é bloqueado em GET", async () => {
  const http = require("node:http");
  const getWithHost = (base, urlPath, host) =>
    new Promise((resolve, reject) => {
      const u = new URL(urlPath, base);
      const req = http.request(
        { hostname: u.hostname, port: u.port, path: u.pathname, method: "GET", headers: { Host: host } },
        (res) => {
          res.resume();
          res.on("end", () => resolve(res.statusCode));
        }
      );
      req.on("error", reject);
      req.end();
    });

  const srv = await startServer(tmpDir("lp-sec-rebind-"));
  try {
    const port = new URL(srv.base).port;
    for (const p of ["/api/libraries", "/api/progress", "/"]) {
      assert.strictEqual(await getWithHost(srv.base, p, `evil.example.com:${port}`), 403, `GET ${p} com Host externo`);
    }
    assert.strictEqual(await getWithHost(srv.base, "/api/libraries", `127.0.0.1:${port}`), 200);
    assert.strictEqual(await getWithHost(srv.base, "/api/libraries", `localhost:${port}`), 200);
  } finally {
    await srv.stop();
  }
});

// ---------------------------------------------------------------------------
// 6. Inatividade e Economia de Energia (Lógica pura)
// ---------------------------------------------------------------------------
test("Inatividade e Economia de Energia: controle de ociosidade e timeout", () => {
  const origTimeout = getIdleTimeoutMinutes();
  const origLast = lastActivityAt();

  try {
    // 1. recordActivity deve atualizar o timestamp de última atividade
    const before = Date.now() - 50;
    setLastActivityAt(before);
    assert.strictEqual(lastActivityAt(), before);
    recordActivity();
    assert.ok(lastActivityAt() >= before);

    // 2. setIdleTimeoutMinutes altera o timeout
    setIdleTimeoutMinutes(60);
    assert.strictEqual(getIdleTimeoutMinutes(), 60);

    // 3. checkIdleStatus quando timeout = 0 (desativado) nunca encerra
    setIdleTimeoutMinutes(0);
    setLastActivityAt(Date.now() - 1000000);
    assert.strictEqual(checkIdleStatus(), false);

    // 4. checkIdleStatus quando ativo mas com atividade recente não encerra
    setIdleTimeoutMinutes(30);
    setLastActivityAt(Date.now());
    assert.strictEqual(checkIdleStatus(), false);

    // 5. isSystemBusy detecta slots pesados ocupados
    const origSlots = heavySlots.used;
    try {
      heavySlots.used = 1;
      assert.strictEqual(isSystemBusy(), true);
      // Se ocupado, checkIdleStatus renova atividade e não encerra
      setLastActivityAt(Date.now() - 3600000);
      assert.strictEqual(checkIdleStatus(), false);
      assert.ok(Date.now() - lastActivityAt() < 1000, "Deve ter renovado lastActivityAt");
    } finally {
      heavySlots.used = origSlots;
    }
  } finally {
    setIdleTimeoutMinutes(origTimeout);
    setLastActivityAt(origLast);
  }
});

test("Segurança Admin/Host Bypass: cabeçalhos HTTP manipulados e LP_REMOTE_ADMIN exigem autenticação real", async () => {
  const {
    isAuthorizedAdminRequest,
    isAllowedHostHeader,
    requireAdminOrLocal,
  } = require("../server");

  const prevRemote = process.env.LP_REMOTE_ADMIN;
  const prevToken = process.env.LP_ADMIN_TOKEN;
  const prevAllowed = process.env.LP_ALLOWED_HOSTS;

  try {
    delete process.env.LP_REMOTE_ADMIN;
    delete process.env.LP_ADMIN_TOKEN;
    delete process.env.LP_ALLOWED_HOSTS;

    // 1. Spoofing de Host / X-Forwarded-* por cliente remoto NUNCA pode autorizar admin
    const spoofedReqs = [
      { socket: { remoteAddress: "192.168.1.50" }, headers: { host: "aml-s9xx-box" } },
      { socket: { remoteAddress: "100.87.127.9" }, headers: { host: "evil.ts.net" } },
      { socket: { remoteAddress: "10.0.0.5" }, headers: { host: "localhost", "x-forwarded-for": "127.0.0.1", "x-forwarded-host": "localhost" } },
      { socket: { remoteAddress: "192.168.1.50" }, headers: { host: "192.168.1.10:4173", "x-real-ip": "127.0.0.1" } },
    ];
    for (const r of spoofedReqs) {
      assert.strictEqual(isAuthorizedAdminRequest(r), false, "Host/X-Forwarded-* não deve autorizar cliente remoto");
    }

    // 2. Host headers não configurados (.ts.net / aml-s9xx-box) são bloqueados contra DNS rebinding
    assert.strictEqual(isAllowedHostHeader("aml-s9xx-box:4173"), false);
    assert.strictEqual(isAllowedHostHeader("attacker.ts.net:4173"), false);
    process.env.LP_ALLOWED_HOSTS = "aml-s9xx-box,box.tail.ts.net";
    assert.strictEqual(isAllowedHostHeader("aml-s9xx-box:4173"), true);
    assert.strictEqual(isAllowedHostHeader("box.tail.ts.net:4173"), true);
    assert.strictEqual(isAllowedHostHeader("other.ts.net:4173"), false);

    // Mesmo com LP_ALLOWED_HOSTS permitindo o Host, cliente remoto NÃO ganha privilégio admin via Host
    assert.strictEqual(
      isAuthorizedAdminRequest({ socket: { remoteAddress: "100.87.127.9" }, headers: { host: "aml-s9xx-box:4173" } }),
      false,
    );

    // 3. Origin/Referer sem Host deve ser rejeitado (CSRF)
    const noHostOrigin = verifyCsrfAndSafeOrigin({ headers: { origin: "http://localhost:4173" } });
    assert.strictEqual(noHostOrigin.ok, false);
    assert.strictEqual(noHostOrigin.status, 403);

    // 4. LP_REMOTE_ADMIN=1 SEM LP_ADMIN_TOKEN deve manter bloqueio remoto (403 no middleware)
    process.env.LP_REMOTE_ADMIN = "1";
    assert.strictEqual(
      isAuthorizedAdminRequest({ socket: { remoteAddress: "192.168.1.50" }, headers: { host: "192.168.1.10:4173" } }),
      false,
    );

    let nextCalled = false;
    let statusCode = 0;
    let body = null;
    const mockRes = {
      status(c) { statusCode = c; return this; },
      json(b) { body = b; return this; },
    };
    requireAdminOrLocal(
      { socket: { remoteAddress: "192.168.1.50" }, headers: { host: "192.168.1.10:4173" } },
      mockRes,
      () => { nextCalled = true; },
    );
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(statusCode, 403);
    assert.ok(body && typeof body.error === "string");

    // 5. LP_REMOTE_ADMIN=1 COM LP_ADMIN_TOKEN exige token válido (Bearer ou X-Admin-Token)
    process.env.LP_ADMIN_TOKEN = "super-secret-token-123";
    assert.strictEqual(
      isAuthorizedAdminRequest({ socket: { remoteAddress: "192.168.1.50" }, headers: { host: "192.168.1.10:4173" } }),
      false,
    );
    assert.strictEqual(
      isAuthorizedAdminRequest({ socket: { remoteAddress: "192.168.1.50" }, headers: { host: "192.168.1.10:4173", authorization: "Bearer errado" } }),
      false,
    );
    assert.strictEqual(
      isAuthorizedAdminRequest({ socket: { remoteAddress: "192.168.1.50" }, headers: { host: "192.168.1.10:4173", authorization: "Bearer super-secret-token-123" } }),
      true,
    );
    assert.strictEqual(
      isAuthorizedAdminRequest({ socket: { remoteAddress: "192.168.1.50" }, headers: { host: "192.168.1.10:4173", "x-admin-token": "super-secret-token-123" } }),
      true,
    );

    // 6. Integração HTTP: tentativas de bypass em rotas admin retornam 403
    const http = require("node:http");
    const postRaw = (port, urlPath, headers, payload) =>
      new Promise((resolve, reject) => {
        const req = http.request(
          { hostname: "127.0.0.1", port, path: urlPath, method: "POST", headers },
          (res) => {
            res.resume();
            res.on("end", () => resolve(res.statusCode));
          },
        );
        req.on("error", reject);
        req.end(payload);
      });

    const secDir = tmpDir("lp-sec-bypass-");
    delete process.env.LP_ALLOWED_HOSTS;
    const srv = await startServer(secDir, { LP_DISABLE_VOLUME_SYNC: "1", LP_ALLOWED_HOSTS: "", LP_REMOTE_ADMIN: "", LP_ADMIN_TOKEN: "" });
    try {
      const port = new URL(srv.base).port;
      assert.strictEqual(
        await postRaw(port, "/api/progress/clear", { Host: `aml-s9xx-box:${port}`, "Content-Type": "application/json" }, JSON.stringify({ all: true })),
        403,
      );
      assert.strictEqual(
        await postRaw(port, "/api/ai/config", { Host: `evil.ts.net:${port}`, "Content-Type": "application/json" }, JSON.stringify({})),
        403,
      );
    } finally {
      await srv.stop();
      fsSync.rmSync(secDir, { recursive: true, force: true });
    }
  } finally {
    if (prevRemote === undefined) delete process.env.LP_REMOTE_ADMIN; else process.env.LP_REMOTE_ADMIN = prevRemote;
    if (prevToken === undefined) delete process.env.LP_ADMIN_TOKEN; else process.env.LP_ADMIN_TOKEN = prevToken;
    if (prevAllowed === undefined) delete process.env.LP_ALLOWED_HOSTS; else process.env.LP_ALLOWED_HOSTS = prevAllowed;
  }
});
