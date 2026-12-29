// Testes do Painel Tutor IA estilo Bottom Sheet Encaixado no mobile (<= 640px).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const TUTOR_JS_PATH = path.join(ROOT, "public", "js", "tutor.js");
const STYLES_CSS_PATH = path.join(ROOT, "public", "styles.css");

function loadTutorSandbox(opts = {}) {
  const bodyClasses = new Set();
  const drawerClasses = new Set();
  const makeClassList = (set) => ({
    add: (...cls) => cls.forEach((c) => set.add(c)),
    remove: (...cls) => cls.forEach((c) => set.delete(c)),
    toggle: (c, force) => {
      if (force === undefined) {
        if (set.has(c)) { set.delete(c); return false; }
        set.add(c); return true;
      }
      if (force) set.add(c); else set.delete(c);
      return !!force;
    },
    contains: (c) => set.has(c),
  });

  const styleMap = {};
  const drawer = {
    hidden: false,
    classList: makeClassList(drawerClasses),
    style: {
      setProperty: (k, v) => { styleMap[k] = v; },
      removeProperty: (k) => { delete styleMap[k]; },
    },
    setAttribute() {},
    removeAttribute() {},
  };
  const backdrop = {
    hidden: false,
    style: {},
    setAttribute() {},
    removeAttribute() {},
  };
  const toggleBtn = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, title: "" };
  const handleBtn = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, title: "" };
  const messagesEl = { scrollTop: 0, scrollHeight: 500 };
  const playerEl = {
    getBoundingClientRect: () => ({ bottom: opts.playerBottom ?? 255 }),
  };

  const windowObj = {
    innerHeight: opts.innerHeight ?? 800,
    visualViewport: opts.visualViewport || { height: opts.innerHeight ?? 800, offsetTop: 0 },
    matchMedia: (q) => ({
      matches: q.includes("max-width: 640px") ? (opts.isMobile !== false) : false,
    }),
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
  };

  const documentObj = {
    body: { classList: makeClassList(bodyClasses) },
    getElementById: (id) => ({
      "tutor-drawer": drawer,
      "tutor-backdrop": backdrop,
      "tutor-sheet-toggle": toggleBtn,
      "tutor-drag-handle": handleBtn,
      "tutor-messages": messagesEl,
      "player-wrap": playerEl,
    })[id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
  };

  const sandbox = {
    document: documentObj,
    window: windowObj,
    setTimeout: (cb) => { cb(); return 1; },
    clearTimeout: () => {},
  };
  vm.runInNewContext(fs.readFileSync(TUTOR_JS_PATH, "utf8"), sandbox);
  return { sandbox, bodyClasses, drawerClasses, drawer, styleMap, toggleBtn, handleBtn, messagesEl, windowObj };
}

test("computeTutorSheetSnapDecision: regras de snap por distância e velocidade", () => {
  const { sandbox } = loadTutorSandbox();
  const snap = sandbox.computeTutorSheetSnapDecision;
  const base = { dockedHeight: 545, expandedHeight: 752 };

  // A partir de docked
  assert.equal(snap({ ...base, startState: "docked", startHeight: 545, currentHeight: 620, deltaY: -75, velocityY: -0.1 }), "expanded");
  assert.equal(snap({ ...base, startState: "docked", startHeight: 545, currentHeight: 575, deltaY: -30, velocityY: -0.6 }), "expanded");
  assert.equal(snap({ ...base, startState: "docked", startHeight: 545, currentHeight: 440, deltaY: 105, velocityY: 0.1 }), "close");
  assert.equal(snap({ ...base, startState: "docked", startHeight: 545, currentHeight: 515, deltaY: 30, velocityY: 0.6 }), "close");
  assert.equal(snap({ ...base, startState: "docked", startHeight: 545, currentHeight: 520, deltaY: 25, velocityY: 0.05 }), "docked");

  // A partir de expanded
  assert.equal(snap({ ...base, startState: "expanded", startHeight: 752, currentHeight: 670, deltaY: 82, velocityY: 0.1 }), "docked");
  assert.equal(snap({ ...base, startState: "expanded", startHeight: 752, currentHeight: 720, deltaY: 32, velocityY: 0.6 }), "docked");
  assert.equal(snap({ ...base, startState: "expanded", startHeight: 752, currentHeight: 300, deltaY: 452, velocityY: 0.2 }), "close");
  assert.equal(snap({ ...base, startState: "expanded", startHeight: 752, currentHeight: 580, deltaY: 172, velocityY: 1.3 }), "close");
  assert.equal(snap({ ...base, startState: "expanded", startHeight: 752, currentHeight: 730, deltaY: 22, velocityY: 0.05 }), "expanded");
});

test("measureTutorMobileSheetMetrics e auto-expansão com teclado virtual", () => {
  const { sandbox, bodyClasses, drawerClasses, styleMap, windowObj } = loadTutorSandbox({
    innerHeight: 800,
    playerBottom: 255,
    visualViewport: { height: 800, offsetTop: 0 },
  });

  sandbox.tutorState.open = true;
  sandbox.applyTutorMobileSheetState("docked");

  let m = sandbox.measureTutorMobileSheetMetrics();
  assert.equal(m.dockedHeight, 545);
  assert.equal(m.expandedHeight, Math.round(800 * 0.94));
  assert.equal(m.kbBottom, 0);
  assert.equal(m.keyboardOpen, false);
  assert.equal(bodyClasses.has("tutor-mobile-docked"), true);
  assert.equal(drawerClasses.has("is-sheet-docked"), true);
  assert.equal(styleMap["--tutor-sheet-docked-h"], "545px");

  // Simula teclado virtual reduzindo visualViewport para 420px (área sob o vídeo = 165px < 220px)
  windowObj.visualViewport = { height: 420, offsetTop: 0 };
  sandbox.syncTutorMobileSheetForViewport();
  assert.equal(sandbox.tutorState.mobileSheetState, "expanded");
  assert.equal(sandbox.tutorState.autoExpandedForKeyboard, true);
  assert.equal(bodyClasses.has("tutor-mobile-expanded"), true);
  assert.equal(styleMap["--tutor-sheet-bottom"], "380px");

  // Simula fechamento do teclado virtual -> restaura docked automaticamente
  windowObj.visualViewport = { height: 800, offsetTop: 0 };
  sandbox.syncTutorMobileSheetForViewport();
  assert.equal(sandbox.tutorState.mobileSheetState, "docked");
  assert.equal(sandbox.tutorState.autoExpandedForKeyboard, false);
  assert.equal(bodyClasses.has("tutor-mobile-docked"), true);
});

test("Contratos CSS e DOM do bottom sheet mobile (sem interferir no desktop)", () => {
  const tutorSrc = fs.readFileSync(TUTOR_JS_PATH, "utf8");
  const css = fs.readFileSync(STYLES_CSS_PATH, "utf8");

  assert.match(tutorSrc, /id="tutor-drag-handle"/, "Deve renderizar #tutor-drag-handle acessível");
  assert.match(tutorSrc, /id="tutor-sheet-toggle"/, "Deve renderizar #tutor-sheet-toggle mobile-only");
  assert.match(css, /\.tutor-sheet-toggle-btn\s*\{\s*display:\s*none;/, "Toggle vertical deve ficar oculto no desktop");

  const mobileBlock = css.slice(css.indexOf("/* Responsividade Mobile (≤640px): Bottom Sheet Encaixado"));
  assert.match(mobileBlock, /body\.tutor-open\.tutor-mobile-docked\s+\.tutor-backdrop\s*\{[^}]*opacity:\s*0;[^}]*pointer-events:\s*none;[^}]*backdrop-filter:\s*none;/s, "Docked deve remover backdrop/blur e permitir clique no vídeo");
  assert.match(mobileBlock, /body\.tutor-open\.tutor-mobile-sheet\s*\{[^}]*overflow:\s*hidden;[^}]*overscroll-behavior:\s*none;/s, "Scroll da página de fundo deve ser bloqueado");
  assert.match(mobileBlock, /\.tutor-drag-handle\s*\{[^}]*touch-action:\s*none;/s, "Alça deve definir touch-action: none");
  assert.match(mobileBlock, /\.tutor-header\s*\{[^}]*touch-action:\s*none;/s, "Cabeçalho deve definir touch-action: none");
  assert.match(mobileBlock, /240ms cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\)/, "Transição de snap deve usar 240ms cubic-bezier(0.22, 1, 0.36, 1)");
  assert.match(mobileBlock, /\.tutor-drawer\.is-dragging\s*\{[^}]*transition:\s*none\s*!important;/s, "Durante arraste deve remover transição");
  assert.match(mobileBlock, /\.tutor-messages\s*\{[^}]*overscroll-behavior:\s*contain;/s, "Área de mensagens deve isolar overscroll");
  assert.match(mobileBlock, /\.tutor-quiz-view\s*\{[^}]*overscroll-behavior:\s*contain;/s, "Aba Quiz deve isolar overscroll");
  assert.match(mobileBlock, /\.tutor-fc-view\s*\{[^}]*overscroll-behavior:\s*contain;/s, "Aba Flashcards deve isolar overscroll");
  assert.match(mobileBlock, /\.tutor-drawer\.is-sheet-docked\s+\.tutor-empty-state\s*\{/, "Estado vazio deve ser compactado no modo docked");
  assert.match(mobileBlock, /\.tutor-header-actions\s+\.tutor-expand-btn\s*\{\s*display:\s*none;/, "Botão de expansão lateral desktop deve continuar oculto no mobile");
});
