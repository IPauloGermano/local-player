const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const INDEX_HTML = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
const STYLES_CSS = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
const APP_JS = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");

test("Pesquisa UX 1: index.html possui combobox acessível, ícone integrado, escopo e botão limpar", () => {
  assert.match(INDEX_HTML, /id="search-input"[^>]*role="combobox"/s, "search-input deve ter role=combobox");
  assert.match(INDEX_HTML, /aria-controls="topbar-search-dropdown"/, "search-input deve referenciar topbar-search-dropdown");
  assert.match(INDEX_HTML, /aria-autocomplete="list"/, "search-input deve declarar aria-autocomplete=list");
  assert.match(INDEX_HTML, /id="topbar-search-clear"/, "Deve incluir botão limpar #topbar-search-clear");
  assert.match(INDEX_HTML, /id="topbar-search-scope"/, "Deve incluir indicador de escopo #topbar-search-scope");
  assert.match(INDEX_HTML, /class="topbar-search-icon"/, "Deve incluir ícone SVG integrado de busca");
  assert.match(INDEX_HTML, /class="topbar-search-kbd"/, "Deve incluir dica de atalho de teclado");
});

test("Pesquisa UX 2: highlightSearchMatch destaca termos sem acento e escapa HTML (anti-XSS)", () => {
  const hlStart = APP_JS.indexOf("function highlightSearchMatch(");
  const hlEnd = APP_JS.indexOf("function searchTypeSvg(");
  assert.ok(hlStart !== -1 && hlEnd > hlStart, "highlightSearchMatch deve existir em app.js");
  const hlSrc = APP_JS.slice(hlStart, hlEnd);

  const ctx = {
    escapeHtml: (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    normalizeStr: (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(),
  };
  vm.runInNewContext(hlSrc, ctx);

  const res = ctx.highlightSearchMatch("Módulo 01 - Introdução ao Node.js", "modulo introducao");
  assert.match(res, /<mark class="search-hl">Módulo<\/mark>/, "Deve destacar 'Módulo' ao buscar 'modulo'");
  assert.match(res, /<mark class="search-hl">Introdução<\/mark>/, "Deve destacar 'Introdução' ao buscar 'introducao'");

  const xss = ctx.highlightSearchMatch('<img src=x onerror=alert(1)>', 'img');
  assert.doesNotMatch(xss, /<img/, "Deve escapar tags HTML perigosas");
  assert.match(xss, /&lt;<mark class="search-hl">img<\/mark>/, "Deve destacar com segurança após escape");
});

test("Pesquisa UX 3: cards sem emojis crus, sem estilos inline e dropdown leve sem backdrop-filter", () => {
  const lessonCardFn = APP_JS.slice(
    APP_JS.indexOf("function renderSearchLessonCard("),
    APP_JS.indexOf("function renderSearchMaterialCard(")
  );
  assert.doesNotMatch(lessonCardFn, /📂/, "renderSearchLessonCard não deve usar emoji cru 📂");
  assert.match(lessonCardFn, /highlightSearchMatch/, "renderSearchLessonCard deve destacar termos correspondentes");

  const matCardFn = APP_JS.slice(
    APP_JS.indexOf("function renderSearchMaterialCard("),
    APP_JS.indexOf("function renderSearchResultsView(")
  );
  assert.doesNotMatch(matCardFn, /style="/, "renderSearchMaterialCard não deve usar style inline");
  assert.match(matCardFn, /search-tag-badge--material/, "renderSearchMaterialCard deve usar classe semântica");

  const ddRule = STYLES_CSS.match(/\.topbar-search-dropdown\s*\{[^}]*\}/s);
  assert.ok(ddRule, ".topbar-search-dropdown deve existir em styles.css");
  assert.doesNotMatch(ddRule[0], /backdrop-filter/, "Dropdown de busca não deve usar backdrop-filter pesado em TV Box");
  assert.match(STYLES_CSS, /\.search-filter-chip\.is-active\s*\{[^}]*--lp-text-on-accent/s, "Chip ativo de filtro deve manter contraste WCAG AA");
  assert.match(APP_JS, /aria-activedescendant/, "Navegação por setas deve atualizar aria-activedescendant");
});
