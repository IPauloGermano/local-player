const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const vm = require("node:vm");

const tutorJs = fs.readFileSync("public/js/tutor.js", "utf8");
const routesJs = fs.readFileSync("server/tutor/routes.js", "utf8");
const css = fs.readFileSync("public/styles.css", "utf8");

// Extrai classifyTutorError isolada para testar o comportamento real.
function loadClassifier() {
  const m = tutorJs.match(/const TUTOR_SETTINGS_ACTION[\s\S]*?function classifyTutorError[\s\S]*?\r?\n\}\r?\n/);
  assert.ok(m, "classifyTutorError deve existir em tutor.js");
  const ctx = {};
  vm.runInNewContext(m[0] + "\nthis.fn = classifyTutorError;", ctx);
  return ctx.fn;
}

test("Tutor erros: sem provedor -> aviso amigável com ação para configurações", () => {
  const c = loadClassifier();
  const e = new Error("Nenhum provedor de IA configurado. Acesse Configurações > ...");
  e.code = "no_provider";
  const info = c(e);
  assert.strictEqual(info.kind, "warning");
  assert.strictEqual(info.title, "Tutor AI indisponível");
  assert.ok(!/Provedores LLM|Acesse Configurações/.test(info.text), "sem detalhes internos");
  assert.strictEqual(info.action.href, "#/settings/ia");
  assert.strictEqual(info.action.label, "Configurar Tutor AI");
});

test("Tutor erros: falha de rede, timeout e erro genérico não expõem detalhes técnicos", () => {
  const c = loadClassifier();
  const net = c(new TypeError("Failed to fetch"));
  assert.strictEqual(net.kind, "error");
  assert.ok(!/fetch/i.test(net.text));
  const http = c(new Error("Erro HTTP 500"));
  assert.ok(!/HTTP|500/.test(http.text));
  assert.ok(http.title && http.text);
  const auth = c(new Error("401 Unauthorized: invalid api key sk-123"));
  assert.ok(!/sk-123|401/.test(auth.text));
  assert.ok(auth.action, "chave inválida oferece ação de revisar provedor");
});

function loadFeedbackRenderer() {
  const m = tutorJs.match(/const TUTOR_FEEDBACK_ICONS[\s\S]*?function tutorFeedbackHtml[\s\S]*?\r?\n\}\r?\n/);
  assert.ok(m, "tutorFeedbackHtml deve existir em tutor.js");
  const ctx = {
    escapeHtml: (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
  };
  vm.runInNewContext(m[0] + "\nthis.fn = tutorFeedbackHtml;", ctx);
  return ctx.fn;
}

test("Tutor erros: diferencia 403 admin, 403 provedor, 401, 429 e 502/503 com retry adequado", () => {
  const c = loadClassifier();

  const adminErr = new Error("Acesso administrativo restrito a localhost ou cliente autenticado com LP_ADMIN_TOKEN");
  adminErr.status = 403;
  const adminInfo = c(adminErr);
  assert.strictEqual(adminInfo.title, "Acesso remoto bloqueado");
  assert.strictEqual(adminInfo.retryable, false);
  assert.ok(!/API Key|LP_ADMIN_TOKEN/i.test(adminInfo.text));

  const provForbidden = new Error("Forbidden");
  provForbidden.status = 403;
  const provInfo = c(provForbidden);
  assert.strictEqual(provInfo.title, "Acesso recusado pelo provedor");
  assert.strictEqual(provInfo.retryable, false);
  assert.ok(provInfo.action);

  const authErr = new Error("Invalid API key");
  authErr.status = 401;
  const authInfo = c(authErr);
  assert.strictEqual(authInfo.title, "API Key inválida");
  assert.strictEqual(authInfo.retryable, false);
  assert.ok(!/\b401\b/.test(authInfo.text));

  const rateErr = new Error("Rate limit exceeded");
  rateErr.status = 429;
  const rateInfo = c(rateErr);
  assert.strictEqual(rateInfo.kind, "warning");
  assert.strictEqual(rateInfo.retryable, true);
  assert.ok(!/\b429\b/.test(rateInfo.text));

  const badGw = new Error("Bad Gateway");
  badGw.status = 502;
  const badGwInfo = c(badGw);
  assert.strictEqual(badGwInfo.kind, "warning");
  assert.strictEqual(badGwInfo.retryable, true);
  assert.ok(!/\b502\b/.test(badGwInfo.text));

  const unavailable = new Error("Service Unavailable");
  unavailable.status = 503;
  assert.strictEqual(c(unavailable).retryable, true);

  const render = loadFeedbackRenderer();
  const retryHtml = render(badGwInfo, 3);
  assert.ok(retryHtml.includes('data-tutor-retry="3"'));
  assert.ok(retryHtml.includes("Tentar novamente"));

  const noRetryHtml = render(authInfo, 1);
  assert.ok(!noRetryHtml.includes("data-tutor-retry"));

  assert.ok(tutorJs.includes('e.target.closest("[data-tutor-retry]")'));
});

test("Tutor erros: servidor envia code no_provider e UI renderiza cartão tipado", () => {
  assert.strictEqual((routesJs.match(/code: "no_provider"/g) || []).length, 3);
  assert.ok(tutorJs.includes("tutor-feedback"), "cartão .tutor-feedback renderizado");
  assert.ok(!tutorJs.includes("Não foi possível obter a resposta:"), "mensagem antiga removida");
  for (const k of ["error", "warning", "success", "loading"]) {
    assert.ok(css.includes(`.tutor-feedback--${k}`), `estilo ${k}`);
  }
});
