const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadPlayer() {
  const storage = new Map();
  const context = vm.createContext({
    setupVideoTracking() {},
    window: { addEventListener() {} },
    document: { addEventListener() {}, getElementById() { return null; } },
    localStorage: {
      getItem: key => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key),
    },
  });
  for (const name of ["player", "subtitles"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "../public/js", name + ".js"), "utf8"), context);
  }
  return context;
}

test("O menu compacto mantém os atalhos e deixa as opções nas subtelas", () => {
  const html = loadPlayer().playerSheetRoot();
  for (const page of ["speed", "tracks", "style", "summary"]) {
    assert.ok(html.includes('data-page="' + page + '"'));
  }
  assert.doesNotMatch(html, /data-rate|data-cc=|type="range"/);
});

test("Velocidade sincroniza o resumo, o slider, os chips e a preferência", () => {
  const ctx = loadPlayer();
  const video = { playbackRate: 1 };
  const chips = [0.5, 1, 1.25, 2].map(rate => ({
    dataset: { rate }, setAttribute(_, active) { this.active = active; },
  }));
  const controls = {};
  const sheet = {
    querySelector: key => controls[key] ||= {},
    querySelectorAll: () => chips,
  };
  ctx.syncSheetSpeed(sheet, video);
  assert.equal(controls['[data-page="speed"] span'].textContent, "Normal");
  ctx.changePlaybackSpeed(video, 1);
  ctx.syncSheetSpeed(sheet, video);
  assert.equal(controls["input"].value, 1.25);
  assert.equal(controls['[data-page="speed"] span'].textContent, "1.25×");
  assert.deepEqual(chips.map(c => c.active), ["false", "false", "true", "false"]);
  assert.equal(ctx.localStorage.getItem("course-player-speed"), "1.25");
  assert.match(ctx.playerSheetRoot(), /data-page="clear-progress"/);
});

test("Aparência aplica fundo translúcido, respeita Sem fundo e restaura o padrão", () => {
  const ctx = loadPlayer();
  const values = {};
  const overlay = { style: { setProperty(key, value) { values[key] = value; } } };
  ctx.applySubtitleStyle(overlay);
  assert.equal(values["--st-bg-color"], "rgba(0, 0, 0, 0.78)");
  ctx.saveSubtitleStyle({ bg: "none", textColor: "#ffee00", size: "150%" });
  ctx.applySubtitleStyle(overlay);
  assert.equal(values["--st-bg-color"], "transparent");
  assert.equal(values["--st-text-color"], "#ffee00");
  assert.equal(ctx.loadSubtitleStyle().size, "150%");
  ctx.saveSubtitleStyle({ bg: "black-75" });
  ctx.applySubtitleStyle(overlay);
  assert.equal(values["--st-bg-color"], "rgba(0, 0, 0, 0.75)");
  ctx.localStorage.removeItem("course-player-subtitle-style");
  assert.equal(ctx.loadSubtitleStyle().bg, "black-80");
});

test("O painel limita a altura, reserva a área segura e trava o fundo enquanto aberto", () => {
  const css = fs.readFileSync(path.join(__dirname, "../public/styles.css"), "utf8");
  assert.match(css, /html:has\(\.pc-sheet\[open\]\)[^{]*\{[^}]*overflow:\s*hidden/);
  const rule = css.match(/\.pc-sheet\[open\]\s*\{([^}]*)\}/)?.[1] || "";
  assert.match(rule, /max-height:.*6[0-8]dvh/);
  assert.match(rule, /env\(safe-area-inset-bottom\)/);
  assert.match(rule, /position: fixed/);
});

test("Atualizar fica oculto somente na página da aula", () => {
  const css = fs.readFileSync(path.join(__dirname, "../public/styles.css"), "utf8");
  assert.ok(/body\.is-course-view #rescan-btn\s*\{\s*display: none/.test(css));
});

test("O branco padrão aparece selecionado sem ser tratado como cor personalizada", () => {
  const ctx = loadPlayer();
  const panel = {};
  ctx.renderSubtitleStyleView(panel, "root");
  assert.match(panel.innerHTML, />Branco</);
  ctx.renderSubtitleStyleView(panel, "textColor");
  assert.match(panel.innerHTML, /is-selected" data-color="#ffffff"/);
});
