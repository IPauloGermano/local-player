// Testes dos contratos de UX/UI mobile (< 640px) da página de aula, header e player.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const INDEX_HTML = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
const APP_JS = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
const PLAYER_JS = fs.readFileSync(path.join(ROOT, "public", "js", "player.js"), "utf8");
const SUBTITLES_JS = fs.readFileSync(path.join(ROOT, "public", "js", "subtitles.js"), "utf8");
const STYLES_CSS = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");

test("Mobile Header: index.html inclui botão lupa e botão fechar para busca recolhível", () => {
  assert.match(INDEX_HTML, /id="topbar-search-toggle"/, "Deve existir #topbar-search-toggle");
  assert.match(INDEX_HTML, /aria-controls="topbar-search"/, "#topbar-search-toggle deve referenciar topbar-search");
  assert.match(INDEX_HTML, /id="topbar-search-close"/, "Deve existir #topbar-search-close");
});

test("Mobile Header: app.js gerencia abertura, foco automático e fechamento da busca mobile", () => {
  assert.match(APP_JS, /function openMobileSearch\(/, "Deve definir openMobileSearch()");
  assert.match(APP_JS, /function closeMobileSearch\(/, "Deve definir closeMobileSearch()");
  assert.match(APP_JS, /is-search-open/, "Deve alternar classe is-search-open na topbar");
  assert.match(APP_JS, /searchToggleBtn\.addEventListener\("click"/, "Deve ligar clique em #topbar-search-toggle");
  assert.match(APP_JS, /searchCloseBtn\.addEventListener\("click"/, "Deve ligar clique em #topbar-search-close");
});

test("Mobile Header: styles.css mantém linha única compacta (52px), busca colapsada e rescan neutro", () => {
  assert.match(
    STYLES_CSS,
    /@media\s*\(\s*max-width:\s*640px\s*\)[\s\S]*?\.topbar\s*\{[^}]*height:\s*calc\(52px\s*\+\s*env\(safe-area-inset-top\)\);[^}]*flex-wrap:\s*nowrap;/s,
    "Topbar mobile deve ter altura compacta de 52px em linha única"
  );
  assert.match(
    STYLES_CSS,
    /@media\s*\(\s*max-width:\s*640px\s*\)[\s\S]*?\.topbar-search\s*\{[^}]*display:\s*none;/s,
    "Barra de busca deve iniciar recolhida no mobile"
  );
  assert.match(
    STYLES_CSS,
    /@media\s*\(\s*max-width:\s*640px\s*\)[\s\S]*?\.topbar-rescan-btn\s*\{[^}]*background:\s*rgba\(255,\s*255,\s*255,\s*0\.05\);/s,
    "Botão de sincronizar no mobile deve ter estilo neutro sem laranja sólido"
  );
  assert.doesNotMatch(
    STYLES_CSS,
    /@media\s*\(\s*max-width:\s*560px\s*\)\s*\{[^}]*\.topbar\s*\{[^}]*flex-wrap:\s*wrap/s,
    "Regra <= 560px não deve mais quebrar a topbar em duas linhas"
  );
});

test("Mobile Aula: course-toolbar oculta, bandeira de marcar aula no título e Limpar progresso no menu ⋮", () => {
  assert.match(APP_JS, /classList\.add\("is-course-view"\)/, "renderCourse deve adicionar is-course-view no body");
  assert.match(APP_JS, /toggleLessonReview/, "app.js deve expor helper compartilhado de bandeira da aula");
  assert.match(APP_JS, /confirmClearCurrentCourseProgress/, "app.js deve expor helper compartilhado de limpar progresso");
  assert.match(PLAYER_JS, /id="lesson-review-flag-btn"/, "player.js deve renderizar #lesson-review-flag-btn na linha de título");
  assert.match(PLAYER_JS, /toggleLessonReview\(/, "player.js deve alternar revisão da aula ao tocar na bandeira");
  assert.doesNotMatch(PLAYER_JS, /id="lesson-fav-btn"/, "estrela de favoritar não deve aparecer no título mobile");
  assert.match(PLAYER_JS, /data-more="clear-progress"/, "player.js deve expor limpar progresso no menu ⋮");
  assert.match(
    STYLES_CSS,
    /@media\s*\(\s*max-width:\s*640px\s*\)[\s\S]*?body\.is-course-view\s+\.course-toolbar\s*\{[^}]*display:\s*none;/s,
    "course-toolbar deve ser ocultada no mobile para o vídeo iniciar logo abaixo do header"
  );
});

test("Mobile Player: full-bleed sem bordas arredondadas, sem play duplicado e sem volume", () => {
  assert.match(
    STYLES_CSS,
    /\.player-wrap\s*\{[^}]*-webkit-tap-highlight-color:\s*transparent;/s,
    "Player deve desativar tap highlight azul nativo do mobile"
  );
  assert.match(
    STYLES_CSS,
    /@media\s*\(\s*max-width:\s*640px\s*\)[\s\S]*?body\.is-course-view\s+\.player-wrap\s*\{[^}]*border-radius:\s*0;[^}]*border:\s*none;/s,
    "Player mobile deve ser full-bleed com border-radius: 0"
  );
  assert.match(
    STYLES_CSS,
    /@media\s*\(\s*max-width:\s*640px\s*\)[\s\S]*?#pc-play,\s*\.player-wrap\s+\.pc-group-vol\s*\{[^}]*display:\s*none;/s,
    "Mobile deve ocultar #pc-play duplicado e .pc-group-vol"
  );
  assert.match(
    STYLES_CSS,
    /@media\s*\(\s*hover:\s*none\s*\)\s+and\s+\(\s*pointer:\s*coarse\s*\)\s*\{\s*\.pc-group-vol\s*\{\s*display:\s*none;\s*\}\s*\}/s,
    "Dispositivos touch puros devem ocultar .pc-group-vol"
  );
  assert.match(
    STYLES_CSS,
    /\.player-wrap\s+\.pc-bottom::before\s*\{[^}]*linear-gradient\(to top,\s*rgba\(0,\s*0,\s*0,\s*0\.75\),\s*transparent\)/s,
    "Barra inferior mobile deve usar gradiente sutil apenas na base"
  );
  assert.match(
    STYLES_CSS,
    /\.player-wrap\s+\.pc-bottom\s+\.pc-btn\s*\{[^}]*background:\s*transparent;[^}]*border-color:\s*transparent;/s,
    "Ícones inferiores mobile não devem ter caixas/bordas pesadas"
  );
});

test("Mobile Search: teclado virtual em retrato não oculta .topbar nem fecha a busca", () => {
  assert.match(
    STYLES_CSS,
    /@media\s*\(orientation:\s*landscape\)\s+and\s+\(max-height:\s*550px\)\s+and\s+\(pointer:\s*coarse\)\s+and\s+\(min-width:\s*641px\)/,
    "Regra de landscape compacto deve exigir min-width: 641px para evitar que o teclado virtual em retrato (width > height) oculte a topbar e feche a busca"
  );
  assert.match(
    STYLES_CSS,
    /\.topbar:not\(\.is-search-open\):not\(:focus-within\)\s*\{\s*display:\s*none;/,
    "Topbar deve permanecer visível em landscape quando a busca estiver aberta ou em foco"
  );
});

test("Mobile Zoom: bloqueio total de zoom (viewport, touch-action, 16px nos inputs e pinça/duplo toque iOS)", () => {
  assert.match(
    INDEX_HTML,
    /name="viewport"[^>]*maximum-scale=1\.0[^>]*user-scalable=no/,
    "Meta viewport deve incluir maximum-scale=1.0 e user-scalable=no"
  );
  assert.match(
    STYLES_CSS,
    /html,\s*body\s*\{[^}]*touch-action:\s*manipulation;/s,
    "html, body deve aplicar touch-action: manipulation"
  );
  assert.match(
    STYLES_CSS,
    /@media\s*\(\s*max-width:\s*640px\s*\)\s*\{[\s\S]*?input:not\(\[type="range"\]\)[\s\S]*?textarea,[\s\S]*?select\s*\{[^}]*font-size:\s*16px;/s,
    "Inputs, textareas e selects no mobile devem ter font-size: 16px para evitar auto-zoom no iOS"
  );
  assert.match(APP_JS, /gesturestart/, "app.js deve bloquear gesturestart (pinça no iOS Safari)");
  assert.match(APP_JS, /e\.touches\.length\s*>\s*1/, "app.js deve bloquear touchmove multi-toque (pinça)");
  assert.match(APP_JS, /isCoarseTouch/, "Bloqueio JS de zoom deve ser restrito a pointer: coarse");
});

test("Mobile Fullscreen: trava orientação em landscape ao entrar e libera ao sair", () => {
  const vm = require("node:vm");
  const events = [];
  const makeCtx = ({ coarse, vw, vh, fsEl = null }) => {
    const playerWrap = {
      requestFullscreen: async () => { events.push("wrap.requestFullscreen"); },
    };
    const sandbox = {
      setupVideoTracking() {},
      window: {
        addEventListener() {},
        matchMedia: (q) => ({ matches: q.includes("pointer: coarse") && coarse }),
      },
      screen: {
        orientation: {
          lock: async (mode) => { events.push(`lock:${mode}`); },
          unlock: () => { events.push("unlock"); },
        },
      },
      document: {
        fullscreenElement: fsEl,
        exitFullscreen: async () => { events.push("exitFullscreen"); },
        addEventListener() {},
        getElementById: (id) => (id === "player-wrap" ? playerWrap : null),
      },
      localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    };
    vm.runInNewContext(PLAYER_JS, sandbox);
    return { sandbox, video: { videoWidth: vw, videoHeight: vh } };
  };

  return (async () => {
    // Mobile touch + vídeo 16:9 -> trava landscape
    let c = makeCtx({ coarse: true, vw: 1920, vh: 1080 });
    await c.sandbox.togglePlayerFullscreen(c.video);
    assert.deepEqual(events.splice(0), ["wrap.requestFullscreen", "lock:landscape"]);

    // Mobile touch + vídeo vertical -> não trava landscape
    c = makeCtx({ coarse: true, vw: 1080, vh: 1920 });
    await c.sandbox.togglePlayerFullscreen(c.video);
    assert.deepEqual(events.splice(0), ["wrap.requestFullscreen"]);

    // Desktop (não-touch) -> não chama lock
    c = makeCtx({ coarse: false, vw: 1920, vh: 1080 });
    await c.sandbox.togglePlayerFullscreen(c.video);
    assert.deepEqual(events.splice(0), ["wrap.requestFullscreen"]);

    // Sair da tela cheia -> unlock
    c = makeCtx({ coarse: true, vw: 1920, vh: 1080, fsEl: {} });
    await c.sandbox.togglePlayerFullscreen(c.video);
    assert.deepEqual(events.splice(0), ["exitFullscreen", "unlock"]);
  })();
});

test("Legendas: container escuro translúcido padrão, padding 2px 8px, radius 4px e max-width 90%", () => {
  assert.match(SUBTITLES_JS, /bg:\s*"black-80"/, "SUBTITLE_STYLE_DEFAULT deve usar fundo escuro translúcido por padrão");
  assert.match(SUBTITLES_JS, /rgba\(0,\s*0,\s*0,\s*0\.78\)/, "subtitles.js deve aplicar opacidade 0.78");
  assert.match(
    STYLES_CSS,
    /\.subtitle-overlay\s*\{[^}]*--st-bg-color:\s*rgba\(0,\s*0,\s*0,\s*0\.78\);[^}]*--st-radius:\s*4px;[^}]*--st-pad-y:\s*2px;[^}]*--st-pad-x:\s*8px;/s,
    "styles.css deve definir defaults de legenda com fundo rgba(0,0,0,0.78), radius 4px e padding 2px 8px"
  );
  assert.match(
    STYLES_CSS,
    /\.subtitle-overlay\s+\.subtitle-overlay-text\s*\{[^}]*max-width:\s*90%;/s,
    "subtitle-overlay-text deve limitar largura a 90%"
  );
});
