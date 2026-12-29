const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const STYLES_PATH = path.join(__dirname, "..", "public", "styles.css");
const TUTOR_JS_PATH = path.join(__dirname, "..", "public", "js", "tutor.js");

test("Tutor IA só foca automaticamente ao abrir o chat no desktop sem toque primário", () => {
  for (const [width, pointer, expected] of [[390, "coarse", 0], [390, "fine", 0], [1100, "coarse", 0], [1280, "fine", 1]]) {
    let focused = 0;
    const drawer = { removeAttribute() {}, classList: { toggle() {} } };
    const input = { focus() { focused++; } };
    const sandbox = {
      document: {
        body: { classList: { add() {}, toggle() {} } },
        getElementById: id => ({ "tutor-drawer": drawer, "tutor-input": input })[id],
      },
      window: { addEventListener() {}, matchMedia: query => ({
        matches: (!query.includes("min-width: 1025px") || width >= 1025)
          && (!query.includes("pointer: fine") || pointer === "fine"),
      }) },
      setTimeout: callback => callback(),
    };
    vm.runInNewContext(fs.readFileSync(TUTOR_JS_PATH, "utf8"), sandbox);
    sandbox.switchTutorTab = sandbox.updateTutorContextMeta = () => {};
    sandbox.openTutorDrawer(null);
    assert.equal(focused, expected, `${width}px / ${pointer}`);
  }
});

test("Tutor IA mantém o painel inferior quando o teclado deixa a tela mais larga que alta", () => {
  const css = fs.readFileSync(STYLES_PATH, "utf8");
  const lateral = css.indexOf("width: clamp(340px, 48vw, 440px)");
  assert.ok(lateral > 0);
  const media = css.slice(css.lastIndexOf("@media", lateral), lateral).split("{")[0];
  assert.match(media, /min-width:\s*641px/);
  assert.match(media, /orientation:\s*landscape/);
  assert.match(media, /pointer:\s*coarse/);
});

test("Tutor mobile input: styles.css oculta footer no mobile para liberar espaço vertical", () => {
  const css = fs.readFileSync(STYLES_PATH, "utf8");
  assert.match(
    css,
    /@media\s*\(max-width:\s*640px\)[\s\S]*?\.tutor-input-footer\s*\{[^}]*display:\s*none\s*!important/,
    "styles.css deve ocultar .tutor-input-footer no mobile para não poluir a tela com instruções de teclado físico",
  );
});

test("Tutor mobile input: styles.css garante centralização de #tutor-send-icon e alinhamento do botão", () => {
  const css = fs.readFileSync(STYLES_PATH, "utf8");
  assert.match(
    css,
    /#tutor-send-icon\s*\{[\s\S]*?display:\s*flex/,
    "#tutor-send-icon deve ter display: flex para centralizar perfeitamente o ícone SVG no botão",
  );
});

test("Tutor mobile input: tutor.js usa SVG de 17px para manter proporção e nitidez no envio", () => {
  const code = fs.readFileSync(TUTOR_JS_PATH, "utf8");
  assert.match(
    code,
    /<svg[^>]*width="17"[^>]*height="17"/,
    "tutor.js deve utilizar ícone de 17px para boa proporção no botão de envio",
  );
});
