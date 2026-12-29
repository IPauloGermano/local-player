// Tutor IA Integrado ao Player (chat contextualizado, streaming SSE, markdown)
// ---------------------------------------------------------------------------

function renderMarkdownToHtml(markdown) {
  if (typeof LocalPlayerScope !== "undefined" && typeof LocalPlayerScope.renderMarkdownToHtml === "function") {
    return LocalPlayerScope.renderMarkdownToHtml(markdown);
  }
  return escapeHtml(markdown || "");
}

// Baixa um texto como arquivo no navegador (sem backend): cria um Blob,
// gera URL temporária e dispara um <a download>. Usado pelos botões
// "⬇ .md / .txt" de cada resposta do assistente.
function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopyText(text));
  }
  return Promise.resolve(fallbackCopyText(text));
}

function fallbackCopyText(text) {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    ta.style.top = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

var _lastDownloadTime = 0;
function downloadTutorFile(filename, text, mime) {
  const now = Date.now();
  if (now - _lastDownloadTime < 1000) return;
  _lastDownloadTime = now;
  try {
    const blob = new Blob([text], { type: mime + ";charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch {}
}

// Detecta pedido explícito de bloco/arquivo md ou txt na mensagem do
// usuário (ex.: "mande em bloco md", "exporta em txt", "me dá em markdown").
// Só nesses casos a resposta seguinte exibe os botões ⬇ .md/.txt.
function tutorExplicitDownloadRequest(userText) {
  const t = String(userText || "").toLowerCase();
  if (!/\b(md|markdown|txt|texto puro)\b/.test(t)) return false;
  return /mande|manda|mandar|gere|gerar|exporte|exportar|baixe|baixar|download|salve|salvar|envi[ea]|enviar|coloque|coloca|trag[ao]|traz|quero|me d[áaàe]|bloco|arquivo|ficheiro|como md|como txt|em md|em txt|em markdown|em texto/i.test(t);
}

function tutorSlug(text) {
  return (text || "tutor")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "").slice(0, 40) || "tutor";
}

// Conversão simples de markdown para texto puro (para o download .txt):
// remove cercas, títulos, ênfases, links e tags, preservando o conteúdo.
function tutorMarkdownToText(md) {
  let t = String(md || "");
  t = t.replace(/^```.*$/gm, "");
  t = t.replace(/^#{1,6}\s+/gm, "");
  t = t.replace(/^>\s?/gm, "");
  t = t.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
  t = t.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  t = t.replace(/\*\*([^*]+)\*\*/g, "$1");
  t = t.replace(/__([^_]+)__/g, "$1");
  t = t.replace(/`([^`]*)`/g, "$1");
  t = t.replace(/<[^>]+>/g, "");
  t = t.replace(/\n{3,}/g, "\n\n");
  return t.trim() + "\n";
}

function downloadTutorMessage(video, index, format) {
  if (!video) return;
  const history = getTutorHistory(video.path);
  const msg = history && history[index];
  if (!msg || msg.role !== "assistant" || !msg.content || !msg.content.trim()) return;
  const base = tutorSlug(typeof lessonTitle === "function" ? lessonTitle(video) : "") + "-tutor-" + (index + 1);
  if (format === "txt") {
    downloadTutorFile(base + ".txt", tutorMarkdownToText(msg.content), "text/plain");
  } else {
    downloadTutorFile(base + ".md", msg.content.trim() + "\n", "text/markdown");
  }
}

const TUTOR_ICONS = {
  chat: `<svg class="tutor-tab-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16H9.5L5.2 19.6a.45.45 0 0 1-.7-.37V6.5Z"/><path d="M8.5 9h7"/><path d="M8.5 12h4.5"/></svg>`,
  quiz: `<svg class="tutor-tab-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 6.8 1.7 1.7 3.3-3.5"/><path d="M12.5 6.8h7"/><circle cx="6.8" cy="12.2" r="1.7"/><path d="M12.5 12.2h7"/><circle cx="6.8" cy="17.6" r="1.7"/><path d="M12.5 17.6h4.5"/></svg>`,
  flashcards: `<svg class="tutor-tab-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 8.5V6.5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-2"/><rect x="3.5" y="8.5" width="13" height="11" rx="2"/><path d="M7 13h6"/><path d="M7 16h3.5"/></svg>`,
};

var tutorState = {
  open: false,
  expanded: false,
  mobileSheetState: "docked", // "docked" | "expanded"
  autoExpandedForKeyboard: false,
  loadingContext: false,
  streaming: false,
  currentVideo: null,
  activeTab: "chat", // "chat" | "quiz" | "flashcards"
  historyByPath: new Map(), // videoPath -> [{ role, content, error?: boolean }]
  contextMetaByPath: new Map(), // videoPath -> contextMeta
  quizByPath: new Map(), // videoPath -> { quiz, currentIndex, answers: Map, finished: bool, loading: bool, error: null }
  flashcardsByPath: new Map(), // videoPath -> { flashcards, currentIndex, flipped: bool, mastery: Map, loading: bool, error: null }
  abortController: null,
};

var tutorSheetRO = null;
var tutorSheetCloseTimer = null;
var tutorSheetViewportWired = false;

function isTutorMobileSheetViewport() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(max-width: 640px)").matches &&
    !window.matchMedia("(min-width: 1025px)").matches
  );
}

function measureTutorMobileSheetMetrics() {
  const vv = (typeof window !== "undefined" && window.visualViewport) || null;
  const layoutH = (typeof window !== "undefined" && Number.isFinite(window.innerHeight))
    ? window.innerHeight
    : 800;
  const vpH = Math.round(
    vv && Number.isFinite(vv.height) ? vv.height : layoutH
  );
  const vvTop = vv && Number.isFinite(vv.offsetTop) ? vv.offsetTop : 0;
  const kbBottom = Math.max(0, Math.round(layoutH - (vvTop + vpH)));

  let playerBottom = 52;
  const playerEl = typeof document !== "undefined" && document.getElementById
    ? document.getElementById("player-wrap")
    : null;
  if (playerEl && typeof playerEl.getBoundingClientRect === "function") {
    playerBottom = Math.max(0, Math.round(playerEl.getBoundingClientRect().bottom));
  } else if (typeof document !== "undefined" && typeof document.querySelector === "function") {
    const topbarEl = document.querySelector(".topbar");
    if (topbarEl && typeof topbarEl.getBoundingClientRect === "function") {
      playerBottom = Math.max(0, Math.round(topbarEl.getBoundingClientRect().bottom));
    }
  }

  const dockedTop = Math.min(Math.max(0, playerBottom), Math.max(0, vpH - 120));
  const rawDockedRoom = Math.round(vpH - playerBottom);
  const dockedHeight = Math.max(160, Math.round(vpH - dockedTop));
  const expandedHeight = Math.max(dockedHeight, Math.round(vpH * 0.94));
  const keyboardOpen = (layoutH - vpH > 100) || (kbBottom > 100);

  return {
    vpH,
    layoutH,
    kbBottom,
    playerBottom,
    dockedTop,
    rawDockedRoom,
    dockedHeight,
    expandedHeight,
    keyboardOpen,
  };
}

function computeTutorSheetSnapDecision({
  startState,
  currentHeight,
  startHeight,
  dockedHeight,
  expandedHeight,
  deltaY,
  velocityY,
}) {
  const FLICK_VELOCITY = 0.45; // px/ms (negativo = cima, positivo = baixo)
  const dy = Number.isFinite(deltaY) ? deltaY : (startHeight - currentHeight);
  const vy = Number.isFinite(velocityY) ? velocityY : 0;
  if (startState === "docked") {
    if (dy < -60 || vy < -FLICK_VELOCITY) return "expanded";
    if (dy > 90 || vy > FLICK_VELOCITY) return "close";
    return "docked";
  }
  if (startState === "expanded") {
    if (
      currentHeight < dockedHeight * 0.65 ||
      dy > (expandedHeight - dockedHeight) + 90 ||
      (vy > 1.1 && dy > 140)
    ) {
      return "close";
    }
    if (dy > 60 || vy > FLICK_VELOCITY) return "docked";
    return "expanded";
  }
  return "docked";
}

function clearTutorMobileSheetStyles() {
  if (tutorSheetCloseTimer) {
    clearTimeout(tutorSheetCloseTimer);
    tutorSheetCloseTimer = null;
  }
  const drawer = typeof document !== "undefined" && document.getElementById
    ? document.getElementById("tutor-drawer")
    : null;
  const bd = typeof document !== "undefined" && document.getElementById
    ? document.getElementById("tutor-backdrop")
    : null;
  if (document.body && document.body.classList && typeof document.body.classList.remove === "function") {
    document.body.classList.remove("tutor-mobile-sheet", "tutor-mobile-docked", "tutor-mobile-expanded");
  }
  if (drawer) {
    drawer.classList?.remove?.("is-sheet-docked", "is-sheet-expanded", "is-dragging");
    if (drawer.style) {
      drawer.style.height = "";
      drawer.style.bottom = "";
      drawer.style.borderTopLeftRadius = "";
      drawer.style.borderTopRightRadius = "";
      drawer.style.removeProperty?.("--tutor-sheet-docked-h");
      drawer.style.removeProperty?.("--tutor-sheet-expanded-h");
      drawer.style.removeProperty?.("--tutor-sheet-bottom");
    }
  }
  if (bd && bd.style) {
    bd.style.opacity = "";
    bd.style.pointerEvents = "";
  }
}

function syncTutorSheetToggleA11y(sheetState) {
  const isExpanded = sheetState === "expanded";
  const label = isExpanded ? "Encaixar abaixo do vídeo" : "Expandir painel";
  const toggleBtn = typeof document !== "undefined" && document.getElementById
    ? document.getElementById("tutor-sheet-toggle")
    : null;
  const handleBtn = typeof document !== "undefined" && document.getElementById
    ? document.getElementById("tutor-drag-handle")
    : null;
  for (const el of [toggleBtn, handleBtn]) {
    if (!el) continue;
    el.setAttribute?.("aria-expanded", String(isExpanded));
    el.setAttribute?.("aria-label", label);
    el.title = label;
  }
}

function applyTutorMobileSheetState(nextState) {
  if (!isTutorMobileSheetViewport() || !tutorState.open) {
    clearTutorMobileSheetStyles();
    return;
  }
  if (tutorSheetCloseTimer) {
    clearTimeout(tutorSheetCloseTimer);
    tutorSheetCloseTimer = null;
  }
  const resolved = nextState === "expanded" ? "expanded" : "docked";
  tutorState.mobileSheetState = resolved;
  const metrics = measureTutorMobileSheetMetrics();
  const targetH = resolved === "expanded" ? metrics.expandedHeight : metrics.dockedHeight;
  const drawer = typeof document !== "undefined" && document.getElementById
    ? document.getElementById("tutor-drawer")
    : null;
  const bd = typeof document !== "undefined" && document.getElementById
    ? document.getElementById("tutor-backdrop")
    : null;

  if (drawer) {
    drawer.classList?.toggle?.("is-sheet-docked", resolved === "docked");
    drawer.classList?.toggle?.("is-sheet-expanded", resolved === "expanded");
    if (drawer.style) {
      drawer.style.setProperty?.("--tutor-sheet-docked-h", metrics.dockedHeight + "px");
      drawer.style.setProperty?.("--tutor-sheet-expanded-h", metrics.expandedHeight + "px");
      drawer.style.setProperty?.("--tutor-sheet-bottom", metrics.kbBottom + "px");
      drawer.style.height = targetH + "px";
      drawer.style.bottom = metrics.kbBottom + "px";
      drawer.style.borderTopLeftRadius = "";
      drawer.style.borderTopRightRadius = "";
    }
  }
  if (document.body && document.body.classList) {
    document.body.classList.add?.("tutor-mobile-sheet");
    document.body.classList.toggle?.("tutor-mobile-docked", resolved === "docked");
    document.body.classList.toggle?.("tutor-mobile-expanded", resolved === "expanded");
  }
  if (bd && bd.style) {
    bd.style.opacity = "";
    bd.style.pointerEvents = "";
  }
  syncTutorSheetToggleA11y(resolved);
}

function syncTutorMobileSheetForViewport() {
  if (!tutorState.open || !isTutorMobileSheetViewport()) {
    clearTutorMobileSheetStyles();
    return;
  }
  const drawer = typeof document !== "undefined" && document.getElementById
    ? document.getElementById("tutor-drawer")
    : null;
  if (drawer && drawer.classList?.contains?.("is-dragging")) return;

  const metrics = measureTutorMobileSheetMetrics();
  if (metrics.keyboardOpen && metrics.rawDockedRoom < 220) {
    if (tutorState.mobileSheetState === "docked") {
      tutorState.autoExpandedForKeyboard = true;
      applyTutorMobileSheetState("expanded");
      const messages = typeof document !== "undefined" && document.getElementById
        ? document.getElementById("tutor-messages")
        : null;
      if (messages) messages.scrollTop = messages.scrollHeight;
    } else {
      applyTutorMobileSheetState(tutorState.mobileSheetState);
    }
  } else if (!metrics.keyboardOpen && tutorState.autoExpandedForKeyboard) {
    tutorState.autoExpandedForKeyboard = false;
    applyTutorMobileSheetState("docked");
  } else {
    applyTutorMobileSheetState(tutorState.mobileSheetState);
  }
}

function attachTutorMobileSheetObservers() {
  detachTutorMobileSheetObservers();
  if (typeof ResizeObserver !== "undefined" && typeof document !== "undefined") {
    const playerEl = document.getElementById?.("player-wrap");
    const topbarEl = document.querySelector?.(".topbar");
    if (playerEl || topbarEl) {
      tutorSheetRO = new ResizeObserver(() => syncTutorMobileSheetForViewport());
      if (playerEl) tutorSheetRO.observe(playerEl);
      if (topbarEl) tutorSheetRO.observe(topbarEl);
    }
  }
  if (!tutorSheetViewportWired && typeof window !== "undefined") {
    tutorSheetViewportWired = true;
    window.addEventListener?.("orientationchange", syncTutorMobileSheetForViewport);
    if (window.visualViewport && typeof window.visualViewport.addEventListener === "function") {
      window.visualViewport.addEventListener("resize", syncTutorMobileSheetForViewport);
      window.visualViewport.addEventListener("scroll", syncTutorMobileSheetForViewport);
    }
  }
}

function detachTutorMobileSheetObservers() {
  if (tutorSheetRO) {
    tutorSheetRO.disconnect();
    tutorSheetRO = null;
  }
  if (tutorSheetViewportWired && typeof window !== "undefined") {
    tutorSheetViewportWired = false;
    window.removeEventListener?.("orientationchange", syncTutorMobileSheetForViewport);
    if (window.visualViewport && typeof window.visualViewport.removeEventListener === "function") {
      window.visualViewport.removeEventListener("resize", syncTutorMobileSheetForViewport);
      window.visualViewport.removeEventListener("scroll", syncTutorMobileSheetForViewport);
    }
  }
}

const TUTOR_CHAT_CACHE_KEY = "lp-tutor-chat-cache-v1";
const TUTOR_QUIZ_CACHE_KEY = "lp-tutor-quiz-cache-v1";
const TUTOR_FC_CACHE_KEY = "lp-tutor-fc-cache-v1";
const TUTOR_CACHE_MAX_LESSONS = 12;
const TUTOR_CACHE_MAX_BYTES = 240000;

function readTutorLocalCache(storageKey) {
  try {
    if (typeof localStorage === "undefined") return {};
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeTutorLocalCache(storageKey, cacheObj) {
  try {
    if (typeof localStorage === "undefined") return;
    const entries = Object.entries(cacheObj)
      .filter(([, v]) => v && typeof v === "object")
      .sort((a, b) => (Number(b[1].updatedAt) || 0) - (Number(a[1].updatedAt) || 0))
      .slice(0, TUTOR_CACHE_MAX_LESSONS);

    while (entries.length > 0) {
      const serialized = JSON.stringify(Object.fromEntries(entries));
      if (serialized.length <= TUTOR_CACHE_MAX_BYTES) {
        localStorage.setItem(storageKey, serialized);
        return;
      }
      entries.pop();
    }
    localStorage.removeItem(storageKey);
  } catch {
    // QuotaExceededError ou modo privado: mantém funcionando apenas em memória
  }
}

function persistTutorHistory(videoPath) {
  if (!videoPath) return;
  const cache = readTutorLocalCache(TUTOR_CHAT_CACHE_KEY);
  const raw = tutorState.historyByPath.get(videoPath);
  const clean = Array.isArray(raw)
    ? raw
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
        .slice(-40)
        .map((m) => {
          const item = { role: m.role, content: m.content };
          if (m.error) item.error = true;
          if (m.errorInfo && typeof m.errorInfo === "object") item.errorInfo = m.errorInfo;
          return item;
        })
    : [];
  if (clean.length === 0) {
    delete cache[videoPath];
  } else {
    cache[videoPath] = { messages: clean, updatedAt: Date.now() };
  }
  writeTutorLocalCache(TUTOR_CHAT_CACHE_KEY, cache);
}

function persistTutorQuiz(videoPath) {
  if (!videoPath) return;
  const cache = readTutorLocalCache(TUTOR_QUIZ_CACHE_KEY);
  const st = tutorState.quizByPath.get(videoPath);
  if (!st || !st.quiz || !Array.isArray(st.quiz.questions) || st.quiz.questions.length === 0) {
    delete cache[videoPath];
  } else {
    cache[videoPath] = {
      quiz: st.quiz,
      currentIndex: Number(st.currentIndex) || 0,
      answers: st.answers && typeof st.answers.entries === "function" ? [...st.answers.entries()] : [],
      finished: !!st.finished,
      updatedAt: Date.now(),
    };
  }
  writeTutorLocalCache(TUTOR_QUIZ_CACHE_KEY, cache);
}

function persistTutorFlashcards(videoPath) {
  if (!videoPath) return;
  const cache = readTutorLocalCache(TUTOR_FC_CACHE_KEY);
  const st = tutorState.flashcardsByPath.get(videoPath);
  if (!st || !st.flashcards || !Array.isArray(st.flashcards.cards) || st.flashcards.cards.length === 0) {
    delete cache[videoPath];
  } else {
    cache[videoPath] = {
      flashcards: st.flashcards,
      currentIndex: Number(st.currentIndex) || 0,
      flipped: !!st.flipped,
      mastery: st.mastery && typeof st.mastery.entries === "function" ? [...st.mastery.entries()] : [],
      updatedAt: Date.now(),
    };
  }
  writeTutorLocalCache(TUTOR_FC_CACHE_KEY, cache);
}

function getTutorHistory(videoPath) {
  if (!tutorState.historyByPath.has(videoPath)) {
    const cached = videoPath ? readTutorLocalCache(TUTOR_CHAT_CACHE_KEY)[videoPath] : null;
    const msgs = cached && Array.isArray(cached.messages) ? cached.messages : [];
    tutorState.historyByPath.set(videoPath, msgs);
  }
  return tutorState.historyByPath.get(videoPath);
}

function getTutorQuizState(videoPath) {
  if (!tutorState.quizByPath.has(videoPath)) {
    const cached = videoPath ? readTutorLocalCache(TUTOR_QUIZ_CACHE_KEY)[videoPath] : null;
    const validQuiz = cached && cached.quiz && Array.isArray(cached.quiz.questions) && cached.quiz.questions.length > 0;
    tutorState.quizByPath.set(videoPath, {
      quiz: validQuiz ? cached.quiz : null,
      currentIndex: validQuiz ? Math.min(Number(cached.currentIndex) || 0, cached.quiz.questions.length - 1) : 0,
      answers: validQuiz && Array.isArray(cached.answers) ? new Map(cached.answers) : new Map(),
      finished: validQuiz ? !!cached.finished : false,
      loading: false,
      error: null,
    });
  }
  return tutorState.quizByPath.get(videoPath);
}

function getTutorFlashcardsState(videoPath) {
  if (!tutorState.flashcardsByPath.has(videoPath)) {
    const cached = videoPath ? readTutorLocalCache(TUTOR_FC_CACHE_KEY)[videoPath] : null;
    const validFc = cached && cached.flashcards && Array.isArray(cached.flashcards.cards) && cached.flashcards.cards.length > 0;
    tutorState.flashcardsByPath.set(videoPath, {
      flashcards: validFc ? cached.flashcards : null,
      currentIndex: validFc ? Math.min(Number(cached.currentIndex) || 0, cached.flashcards.cards.length - 1) : 0,
      flipped: validFc ? !!cached.flipped : false,
      mastery: validFc && Array.isArray(cached.mastery) ? new Map(cached.mastery) : new Map(),
      loading: false,
      error: null,
    });
  }
  return tutorState.flashcardsByPath.get(videoPath);
}

function setTutorExpanded(expanded) {
  tutorState.expanded = !!expanded;
  const drawer = document.getElementById("tutor-drawer");
  const expandBtn = document.getElementById("tutor-expand");
  if (drawer) {
    drawer.classList.toggle("is-expanded", tutorState.expanded);
  }
  if (document.body) {
    document.body.classList.toggle("tutor-expanded", tutorState.open && tutorState.expanded);
  }
  if (expandBtn) {
    const action = tutorState.expanded ? "Recolher painel" : "Expandir painel";
    expandBtn.setAttribute("aria-expanded", String(tutorState.expanded));
    expandBtn.setAttribute("aria-label", action);
    expandBtn.title = action;
  }
}

function initTutorDrawer(video) {
  const slot = document.getElementById("tutor-drawer-slot");
  if (!slot) return;

  const currentLessonTitle = video ? escapeHtml(lessonTitle(video)) : "Aula atual";
  const expandLabel = tutorState.expanded ? "Recolher painel" : "Expandir painel";

  slot.innerHTML = `
    <aside class="tutor-drawer${tutorState.expanded ? " is-expanded" : ""}" id="tutor-drawer" hidden aria-label="Tutor IA">
      <button type="button" class="tutor-drag-handle" id="tutor-drag-handle" aria-controls="tutor-drawer" aria-expanded="false" aria-label="Expandir painel" title="Arraste ou toque para expandir">
        <span class="tutor-drag-pill" aria-hidden="true"></span>
      </button>
      <div class="tutor-header">
        <div class="tutor-header-meta">
          <div class="tutor-lesson-badge" id="tutor-lesson-badge" title="${currentLessonTitle}">${currentLessonTitle}</div>
          <span class="tutor-status-badge" id="tutor-context-chip" title="Contexto da aula">
            <span class="tutor-context-label" id="tutor-context-label">Contexto</span>
          </span>
        </div>
        <div class="tutor-header-actions">
          <button type="button" class="tutor-icon-btn tutor-expand-btn" id="tutor-expand" aria-controls="tutor-drawer"
            aria-expanded="${tutorState.expanded}" aria-label="${expandLabel}" title="${expandLabel}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m18 7-5 5 5 5"/>
              <path d="m11 7-5 5 5 5"/>
            </svg>
          </button>
          <button type="button" class="tutor-icon-btn" id="tutor-new-chat" title="Limpar e reiniciar" aria-label="Limpar e reiniciar">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
            <span class="tutor-btn-label" id="tutor-reset-btn-label">Novo</span>
          </button>
          <button type="button" class="tutor-icon-btn tutor-sheet-toggle-btn" id="tutor-sheet-toggle" aria-controls="tutor-drawer" aria-expanded="false" aria-label="Expandir painel" title="Expandir painel">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="18 15 12 9 6 15"></polyline>
            </svg>
          </button>
          <button type="button" class="tutor-icon-btn tutor-close-btn" id="tutor-close" aria-label="Fechar Tutor IA" title="Fechar (Esc)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Barra de Abas -->
      <div class="tutor-tab-bar" role="tablist">
        <button type="button" class="tutor-tab-btn ${tutorState.activeTab === 'chat' ? 'active' : ''}" data-tab="chat" role="tab" aria-selected="${tutorState.activeTab === 'chat'}">
          ${TUTOR_ICONS.chat}
          <span>Chat</span>
        </button>
        <button type="button" class="tutor-tab-btn ${tutorState.activeTab === 'quiz' ? 'active' : ''}" data-tab="quiz" role="tab" aria-selected="${tutorState.activeTab === 'quiz'}">
          ${TUTOR_ICONS.quiz}
          <span>Quiz</span>
        </button>
        <button type="button" class="tutor-tab-btn ${tutorState.activeTab === 'flashcards' ? 'active' : ''}" data-tab="flashcards" role="tab" aria-selected="${tutorState.activeTab === 'flashcards'}">
          ${TUTOR_ICONS.flashcards}
          <span>Flashcards</span>
        </button>
      </div>

      <!-- View: Chat -->
      <div class="tutor-view-container" id="tutor-view-chat" ${tutorState.activeTab === 'chat' ? '' : 'hidden'}>
        <div class="tutor-messages" id="tutor-messages" role="log" aria-live="polite"></div>
        <div class="tutor-input-container">
          <div class="tutor-input-wrap">
            <label for="tutor-input" class="visually-hidden">Tire sua dúvida sobre esta aula</label>
            <textarea class="tutor-textarea" id="tutor-input" rows="1" placeholder="Tire sua dúvida sobre esta aula…" aria-describedby="tutor-input-hint"></textarea>
            <button type="button" class="tutor-send-btn" id="tutor-send-btn" title="Enviar pergunta" aria-label="Enviar pergunta">
              <span id="tutor-send-icon">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <line x1="22" y1="2" x2="11" y2="13"></line>
                  <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                </svg>
              </span>
            </button>
          </div>
          <div class="tutor-input-footer" id="tutor-input-hint">
            <span>Shift + Enter para quebrar linha · Enter para enviar</span>
          </div>
        </div>
      </div>

      <!-- View: Quiz -->
      <div class="tutor-view-container" id="tutor-view-quiz" ${tutorState.activeTab === 'quiz' ? '' : 'hidden'}>
        <div class="tutor-quiz-view" id="tutor-quiz-container"></div>
      </div>

      <!-- View: Flashcards -->
      <div class="tutor-view-container" id="tutor-view-flashcards" ${tutorState.activeTab === 'flashcards' ? '' : 'hidden'}>
        <div class="tutor-fc-view" id="tutor-fc-container"></div>
      </div>
    </aside>`;

  wireTutorDrawerEvents(video);
  if (video) {
    updateTutorContextMeta(video);
  }
}

function switchTutorTab(tabName, video) {
  tutorState.activeTab = tabName;
  const currentVid = video || tutorState.currentVideo;

  document.querySelectorAll(".tutor-tab-btn").forEach((btn) => {
    const isAct = btn.dataset.tab === tabName;
    btn.classList.toggle("active", isAct);
    btn.setAttribute("aria-selected", String(isAct));
  });

  const chatView = document.getElementById("tutor-view-chat");
  const quizView = document.getElementById("tutor-view-quiz");
  const fcView = document.getElementById("tutor-view-flashcards");

  if (chatView) chatView.hidden = tabName !== "chat";
  if (quizView) quizView.hidden = tabName !== "quiz";
  if (fcView) fcView.hidden = tabName !== "flashcards";

  const resetLabel = document.getElementById("tutor-reset-btn-label");
  const newChatBtn = document.getElementById("tutor-new-chat");
  const actionLabel = tabName === "chat" ? "Novo" : "Reiniciar";
  const actionTitle = tabName === "chat" ? "Limpar e iniciar novo chat" : (tabName === "quiz" ? "Reiniciar Quiz" : "Reiniciar Flashcards");
  if (resetLabel) {
    resetLabel.textContent = actionLabel;
  }
  if (newChatBtn) {
    newChatBtn.setAttribute("title", actionTitle);
    newChatBtn.setAttribute("aria-label", actionTitle);
  }

  if (tabName === "chat" && currentVid) {
    renderTutorMessages(currentVid);
  } else if (tabName === "quiz" && currentVid) {
    renderTutorQuiz(currentVid);
  } else if (tabName === "flashcards" && currentVid) {
    renderTutorFlashcards(currentVid);
  }
}

function wireTutorDrawerEvents(video) {
  const drawer = document.getElementById("tutor-drawer");
  if (!drawer || drawer.dataset.wired === "true") return;
  drawer.dataset.wired = "true";

  const closeBtn = document.getElementById("tutor-close");
  const backdrop = document.getElementById("tutor-backdrop");
  const newChatBtn = document.getElementById("tutor-new-chat");
  const sendBtn = document.getElementById("tutor-send-btn");
  const input = document.getElementById("tutor-input");
  const messagesEl = document.getElementById("tutor-messages");

  const expandBtn = document.getElementById("tutor-expand");
  expandBtn?.addEventListener("click", () => {
    setTutorExpanded(!tutorState.expanded);
  });

  const sheetToggleBtn = document.getElementById("tutor-sheet-toggle");
  sheetToggleBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    tutorState.autoExpandedForKeyboard = false;
    applyTutorMobileSheetState(tutorState.mobileSheetState === "expanded" ? "docked" : "expanded");
  });

  wireTutorMobileSheetDrag(drawer);

  if (closeBtn) closeBtn.addEventListener("click", () => closeTutorDrawer());
  if (backdrop) {
    backdrop.addEventListener("click", () => {
      if (isTutorMobileSheetViewport() && tutorState.mobileSheetState === "expanded") {
        tutorState.autoExpandedForKeyboard = false;
        applyTutorMobileSheetState("docked");
      } else {
        closeTutorDrawer();
      }
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && tutorState.open) {
      closeTutorDrawer();
    }
  });

  window.addEventListener("resize", () => {
    if (!tutorState.open) return;
    const bd = document.getElementById("tutor-backdrop");
    if (bd) {
      const isDesk = window.matchMedia("(min-width: 1025px)").matches;
      if (isDesk) {
        bd.hidden = true;
        bd.setAttribute("hidden", "");
      } else {
        bd.hidden = false;
        bd.removeAttribute("hidden");
      }
    }
    syncTutorMobileSheetForViewport();
  });

  document.querySelectorAll(".tutor-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchTutorTab(btn.dataset.tab, tutorState.currentVideo || video);
    });
  });

  if (newChatBtn) {
    newChatBtn.addEventListener("click", () => {
      const vid = tutorState.currentVideo || video;
      if (!vid) return;
      if (tutorState.activeTab === "chat") {
        if (tutorState.streaming) stopTutorStreaming();
        tutorState.historyByPath.set(vid.path, []);
        persistTutorHistory(vid.path);
        renderTutorMessages(vid);
      } else if (tutorState.activeTab === "quiz") {
        restartQuiz(vid);
      } else if (tutorState.activeTab === "flashcards") {
        restartFlashcards(vid);
      }
    });
  }

  if (input) {
    const supportsFieldSizing =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("field-sizing", "content");

    if (!supportsFieldSizing) {
      input.addEventListener("input", () => {
        input.style.height = "auto";
        const isLowLandscape = window.innerHeight <= 550 && window.innerWidth > window.innerHeight;
        const minH = isLowLandscape ? 30 : (window.innerWidth <= 640 ? 40 : 36);
        input.style.height = Math.min(160, Math.max(minH, input.scrollHeight)) + "px";
      });
    }

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        if (e.isComposing || e.keyCode === 229) return;
        e.preventDefault();
        triggerTutorSend(tutorState.currentVideo || video);
      }
    });

    input.addEventListener("focus", () => {
      if (!isTutorMobileSheetViewport()) return;
      syncTutorMobileSheetForViewport();
      setTimeout(() => {
        if (tutorState.open) syncTutorMobileSheetForViewport();
      }, 250);
    });
  }

  if (sendBtn) {
    sendBtn.addEventListener("click", () => {
      if (tutorState.streaming) {
        stopTutorStreaming();
      } else {
        triggerTutorSend(tutorState.currentVideo || video);
      }
    });
  }

  if (messagesEl) {
    messagesEl.addEventListener("click", (e) => {
      // Botão de copiar código
      const copyBtn = e.target.closest(".tutor-code-copy-btn");
      if (copyBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (copyBtn.disabled) return;
        copyBtn.disabled = true;
        const card = copyBtn.closest(".tutor-code-card");
        const code = card?.querySelector("code")?.textContent || "";
        if (code) {
          copyTextToClipboard(code).then(() => {
            const textSpan = copyBtn.querySelector(".tutor-copy-text");
            if (textSpan) textSpan.textContent = "Copiado!";
            copyBtn.classList.add("copied");
            setTimeout(() => {
              if (textSpan) textSpan.textContent = "Copiar";
              copyBtn.classList.remove("copied");
              copyBtn.disabled = false;
            }, 2000);
          }).catch(() => {
            copyBtn.disabled = false;
          });
        } else {
          copyBtn.disabled = false;
        }
        return;
      }

      // Botão de tentar novamente em erros recuperáveis
      const retryBtn = e.target.closest("[data-tutor-retry]");
      if (retryBtn && retryBtn.dataset.tutorRetry !== undefined) {
        e.preventDefault();
        e.stopPropagation();
        if (tutorState.streaming) return;
        const vid = tutorState.currentVideo || video;
        if (!vid) return;
        const history = getTutorHistory(vid.path);
        const errIdx = parseInt(retryBtn.dataset.tutorRetry, 10);
        if (!Number.isInteger(errIdx) || errIdx < 0 || errIdx >= history.length) return;
        let userIdx = -1;
        for (let j = errIdx - 1; j >= 0; j--) {
          if (history[j] && history[j].role === "user" && history[j].content) {
            userIdx = j;
            break;
          }
        }
        if (userIdx === -1) return;
        const retryText = history[userIdx].content;
        history.splice(errIdx, 1);
        if (userIdx === errIdx - 1) {
          history.splice(userIdx, 1);
        }
        sendTutorMessage(vid, retryText);
        return;
      }

      // Botão de copiar mensagem (usuário ou assistente)
      const copyMsgBtn = e.target.closest("[data-tutor-copy]");
      if (copyMsgBtn && copyMsgBtn.dataset.tutorCopy !== undefined) {
        e.preventDefault();
        e.stopPropagation();
        if (copyMsgBtn.disabled) return;
        copyMsgBtn.disabled = true;
        const vid = tutorState.currentVideo || video;
        const history = getTutorHistory(vid ? vid.path : "");
        const idx = parseInt(copyMsgBtn.dataset.tutorCopy, 10);
        const msg = history[idx];
        if (msg && msg.content) {
          copyTextToClipboard(msg.content).then(() => {
            const span = copyMsgBtn.querySelector("span");
            const prevText = span ? span.textContent : "Copiar";
            if (span) span.textContent = "Copiado!";
            copyMsgBtn.classList.add("copied");
            setTimeout(() => {
              if (span) span.textContent = prevText;
              copyMsgBtn.classList.remove("copied");
              copyMsgBtn.disabled = false;
            }, 2000);
          }).catch(() => {
            copyMsgBtn.disabled = false;
          });
        } else {
          copyMsgBtn.disabled = false;
        }
        return;
      }

      // Botão de download da resposta (.md / .txt)
      const dlBtn = e.target.closest("[data-tutor-dl]");
      if (dlBtn && dlBtn.dataset.tutorMsg !== undefined) {
        e.preventDefault();
        e.stopPropagation();
        if (dlBtn.disabled) return;
        dlBtn.disabled = true;
        const vid = tutorState.currentVideo || video;
        const format = dlBtn.dataset.tutorDl;
        downloadTutorMessage(vid, parseInt(dlBtn.dataset.tutorMsg, 10), format);
        const span = dlBtn.querySelector("span");
        const prevText = span ? span.textContent : format.toUpperCase();
        if (span) span.textContent = "Baixado!";
        dlBtn.classList.add("copied");
        setTimeout(() => {
          if (span) span.textContent = prevText;
          dlBtn.classList.remove("copied");
          dlBtn.disabled = false;
        }, 1500);
        return;
      }

      // Pílula de sugestão rápida
      const pill = e.target.closest(".tutor-suggestion-pill");
      if (pill && pill.dataset.prompt) {
        sendTutorMessage(tutorState.currentVideo || video, pill.dataset.prompt);
        return;
      }

      // Timestamp interativo
      const timeBtn = e.target.closest(".tutor-timestamp-btn");
      if (timeBtn && timeBtn.dataset.time) {
        const seconds = parseFloat(timeBtn.dataset.time);
        const videoEl = document.getElementById("video-el");
        if (videoEl && !isNaN(seconds)) {
          videoEl.currentTime = seconds;
          videoEl.play().catch(() => {});

          timeBtn.classList.add("clicked");
          setTimeout(() => timeBtn.classList.remove("clicked"), 800);
        }
        return;
      }

      // Botão de buscar vídeo alternativo no card de vídeo embed
      const altBtn = e.target.closest(".tutor-video-alt-btn");
      if (altBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (altBtn.disabled) return;

        const card = altBtn.closest(".tutor-video-card");
        if (!card) return;

        const currentId = card.dataset.videoId || "";
        const topic = card.dataset.topic || (tutorState.currentVideo ? lessonTitle(tutorState.currentVideo) : "");

        handleVideoCardAlternative(card, currentId, topic);
        return;
      }
    });
  }
}

function wireTutorMobileSheetDrag(drawer) {
  if (!drawer || typeof drawer.querySelector !== "function") return;
  const handle = drawer.querySelector("#tutor-drag-handle");
  const header = drawer.querySelector(".tutor-header");

  const applyDragVisuals = (newH, metrics) => {
    const clampedH = Math.max(0, newH);
    const visualH = clampedH > metrics.expandedHeight
      ? metrics.expandedHeight + (clampedH - metrics.expandedHeight) * 0.2
      : clampedH;
    drawer.style.height = Math.round(visualH) + "px";
    const span = Math.max(1, metrics.expandedHeight - metrics.dockedHeight);
    const progress = Math.max(0, Math.min(1, (visualH - metrics.dockedHeight) / span));
    const radius = Math.round(progress * 18);
    drawer.style.borderTopLeftRadius = radius + "px";
    drawer.style.borderTopRightRadius = radius + "px";
    const bd = document.getElementById("tutor-backdrop");
    if (bd && bd.style) {
      bd.style.opacity = (progress * 0.55).toFixed(3);
      bd.style.pointerEvents = progress > 0.12 ? "auto" : "none";
    }
    return visualH;
  };

  const finishDrag = (drag, endY) => {
    drawer.classList?.remove?.("is-dragging");
    const deltaY = endY - drag.startY;
    const currentH = Number.isFinite(drag.currentH) ? drag.currentH : drag.startHeight;
    const decision = computeTutorSheetSnapDecision({
      startState: drag.startState,
      currentHeight: currentH,
      startHeight: drag.startHeight,
      dockedHeight: drag.metrics.dockedHeight,
      expandedHeight: drag.metrics.expandedHeight,
      deltaY,
      velocityY: drag.velocityY,
    });
    if (decision === "close") {
      drawer.style.height = "0px";
      const bd = document.getElementById("tutor-backdrop");
      if (bd && bd.style) {
        bd.style.opacity = "0";
        bd.style.pointerEvents = "none";
      }
      if (tutorSheetCloseTimer) clearTimeout(tutorSheetCloseTimer);
      tutorSheetCloseTimer = setTimeout(() => {
        tutorSheetCloseTimer = null;
        closeTutorDrawer();
      }, 180);
    } else {
      tutorState.autoExpandedForKeyboard = false;
      applyTutorMobileSheetState(decision);
    }
  };

  let activeDrag = null;

  const onPointerDown = (e) => {
    if (!isTutorMobileSheetViewport() || !tutorState.open) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    const fromHandle = Boolean(e.target?.closest?.("#tutor-drag-handle"));
    if (!fromHandle && e.target?.closest?.("button, a, input, textarea, select")) return;

    const metrics = measureTutorMobileSheetMetrics();
    const rectH = typeof drawer.getBoundingClientRect === "function"
      ? Math.round(drawer.getBoundingClientRect().height)
      : metrics.dockedHeight;
    activeDrag = {
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: Date.now(),
      startHeight: rectH,
      currentH: rectH,
      startState: tutorState.mobileSheetState,
      metrics,
      dragging: false,
      velocityY: 0,
      fromHandle,
      host: e.currentTarget,
    };
    try {
      e.currentTarget?.setPointerCapture?.(e.pointerId);
    } catch {}
  };

  const onPointerMove = (e) => {
    if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
    const deltaY = e.clientY - activeDrag.startY;
    if (!activeDrag.dragging && Math.abs(deltaY) <= 6) return;
    activeDrag.dragging = true;
    drawer.classList?.add?.("is-dragging");
    const now = Date.now();
    const dt = Math.max(1, now - activeDrag.lastTime);
    activeDrag.velocityY = (e.clientY - activeDrag.lastY) / dt;
    activeDrag.lastY = e.clientY;
    activeDrag.lastTime = now;
    activeDrag.currentH = applyDragVisuals(activeDrag.startHeight - deltaY, activeDrag.metrics);
  };

  const onPointerUp = (e) => {
    if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
    const drag = activeDrag;
    activeDrag = null;
    try {
      drag.host?.releasePointerCapture?.(e.pointerId);
    } catch {}
    if (!drag.dragging) {
      if (drag.fromHandle) {
        tutorState.autoExpandedForKeyboard = false;
        applyTutorMobileSheetState(tutorState.mobileSheetState === "expanded" ? "docked" : "expanded");
      }
      return;
    }
    finishDrag(drag, e.clientY);
  };

  for (const el of [handle, header]) {
    if (!el || typeof el.addEventListener !== "function") continue;
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);
  }

  // Arraste para baixo opcional dentro do corpo rolável apenas quando scrollTop === 0
  if (typeof drawer.querySelectorAll === "function") {
    drawer.querySelectorAll(".tutor-messages, .tutor-quiz-view, .tutor-fc-view").forEach((scrollEl) => {
      if (typeof scrollEl.addEventListener !== "function") return;
      let tDrag = null;
      scrollEl.addEventListener("touchstart", (e) => {
        if (!isTutorMobileSheetViewport() || !tutorState.open || e.touches.length !== 1) return;
        if (scrollEl.scrollTop > 0) return;
        const t = e.touches[0];
        const metrics = measureTutorMobileSheetMetrics();
        const rectH = Math.round(drawer.getBoundingClientRect().height);
        tDrag = {
          startX: t.clientX,
          startY: t.clientY,
          lastY: t.clientY,
          lastTime: Date.now(),
          startHeight: rectH,
          currentH: rectH,
          startState: tutorState.mobileSheetState,
          metrics,
          dragging: false,
          aborted: false,
          velocityY: 0,
        };
      }, { passive: true });

      scrollEl.addEventListener("touchmove", (e) => {
        if (!tDrag || tDrag.aborted || e.touches.length !== 1) return;
        const t = e.touches[0];
        const dx = t.clientX - tDrag.startX;
        const dy = t.clientY - tDrag.startY;
        if (!tDrag.dragging) {
          if (scrollEl.scrollTop > 0 || dy < -4) {
            tDrag.aborted = true;
            return;
          }
          if (dy <= 10 || Math.abs(dy) <= Math.abs(dx) * 1.25) return;
          tDrag.dragging = true;
          tDrag.startY = t.clientY;
          tDrag.lastY = t.clientY;
          tDrag.lastTime = Date.now();
          drawer.classList?.add?.("is-dragging");
        }
        e.preventDefault();
        const now = Date.now();
        const dt = Math.max(1, now - tDrag.lastTime);
        tDrag.velocityY = (t.clientY - tDrag.lastY) / dt;
        tDrag.lastY = t.clientY;
        tDrag.lastTime = now;
        const moveDy = t.clientY - tDrag.startY;
        tDrag.currentH = applyDragVisuals(tDrag.startHeight - moveDy, tDrag.metrics);
      }, { passive: false });

      const endTouch = (e) => {
        if (!tDrag) return;
        const drag = tDrag;
        tDrag = null;
        if (!drag.dragging) return;
        const endY = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientY : drag.lastY;
        finishDrag(drag, endY);
      };
      scrollEl.addEventListener("touchend", endTouch, { passive: true });
      scrollEl.addEventListener("touchcancel", endTouch, { passive: true });
    });
  }
}

async function handleVideoCardAlternative(card, currentId, topic) {
  if (!card) return;
  const actions = card.querySelector(".tutor-video-actions");
  const footer = card.querySelector(".tutor-video-footer");
  const targetHost = actions || footer;
  const altBtn = card.querySelector(".tutor-video-alt-btn");
  if (altBtn) altBtn.disabled = true;

  const prevActionsHtml = targetHost ? targetHost.innerHTML : "";
  if (targetHost) {
    targetHost.innerHTML = `<span class="tutor-video-loading"><span class="tutor-tool-spinner"></span> Buscando...</span>`;
  }

  try {
    const vidPath = tutorState.currentVideo ? tutorState.currentVideo.path : "";
    const libId = tutorState.currentVideo ? (tutorState.currentVideo.libId || "") : "";
    const url = `/api/tutor/video/search?query=${encodeURIComponent(topic)}&excludeId=${encodeURIComponent(currentId)}&lessonPath=${encodeURIComponent(vidPath)}&libraryId=${encodeURIComponent(libId)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Falha na busca de alternativas.");
    const data = await res.json();
    const alternatives = (data && data.videos) ? data.videos : [];
    const nextVideo = alternatives.find((v) => v.id !== currentId) || alternatives[0];

    if (!nextVideo) {
      if (targetHost) {
        targetHost.innerHTML = `<span class="tutor-video-no-alt">Sem alternativas no momento</span>`;
        setTimeout(() => { if (targetHost) targetHost.innerHTML = prevActionsHtml; }, 3000);
      }
      return;
    }

    card.dataset.videoId = nextVideo.id;
    card.dataset.videoUrl = nextVideo.url;
    card.dataset.topic = nextVideo.title;

    const titleEl = card.querySelector(".tutor-video-title");
    if (titleEl) {
      titleEl.textContent = nextVideo.title;
      titleEl.title = nextVideo.title;
    }

    const extBtn = card.querySelector(".tutor-video-external-btn");
    if (extBtn) {
      extBtn.href = nextVideo.url;
    }

    const iframe = card.querySelector(".tutor-video-iframe");
    if (iframe) {
      iframe.src = `https://www.youtube-nocookie.com/embed/${nextVideo.id}?enablejsapi=1&rel=0&modestbranding=1`;
      iframe.title = nextVideo.title;
    }

    if (actions) {
      actions.innerHTML = `
        <span class="tutor-video-replaced-badge" title="Vídeo alternativo carregado">✓ Trocado</span>
        <button type="button" class="tutor-video-alt-btn" data-video-alt="${nextVideo.id}" title="Buscar outro vídeo sobre este tema">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
          <span>Trocar</span>
        </button>
        <a href="${nextVideo.url}" target="_blank" rel="noopener noreferrer" class="tutor-video-external-btn" title="Abrir no YouTube">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          <span>YouTube</span>
        </a>`;
      setTimeout(() => {
        const badge = actions.querySelector(".tutor-video-replaced-badge");
        if (badge) badge.remove();
      }, 3500);
    } else if (footer) {
      footer.innerHTML = `
        <span class="tutor-video-replaced-badge">✓ Trocado</span>
        <button type="button" class="tutor-video-alt-btn" data-video-alt="${nextVideo.id}" title="Buscar outro vídeo sobre este tema">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
          <span>Trocar</span>
        </button>`;
      setTimeout(() => {
        const badge = footer.querySelector(".tutor-video-replaced-badge");
        if (badge) badge.remove();
      }, 3500);
    }
  } catch (err) {
    if (targetHost) {
      targetHost.innerHTML = `<span class="tutor-video-error">${escapeHtml(err.message || "Erro")}</span>`;
      setTimeout(() => { if (targetHost) targetHost.innerHTML = prevActionsHtml; }, 3000);
    }
  }
}

async function updateTutorContextMeta(video, forceRefresh = false) {
  if (!video) return;
  const chip = document.getElementById("tutor-context-chip");
  const label = document.getElementById("tutor-context-label");
  const badge = document.getElementById("tutor-lesson-badge");
  if (badge) badge.textContent = lessonTitle(video);

  if (!forceRefresh && tutorState.contextMetaByPath.has(video.path)) {
    const cached = tutorState.contextMetaByPath.get(video.path);
    if (cached && cached.hasTranscription) {
      applyTutorContextMetaUI(cached);
      return;
    }
  }

  try {
    const url = `/api/tutor/context?path=${encodeURIComponent(video.path)}&libraryId=${encodeURIComponent(video.libId || "")}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Context fetch failed");
    const data = await res.json();
    tutorState.contextMetaByPath.set(video.path, data);
    applyTutorContextMetaUI(data);
  } catch (err) {
    if (label) label.textContent = "Contexto ativo";
  }
}

function applyTutorContextMetaUI(data) {
  const chip = document.getElementById("tutor-context-chip");
  const label = document.getElementById("tutor-context-label");
  if (!chip || !label || !data) return;

  const parts = [];
  if (data.hasTranscription) {
    parts.push("Transcrição");
  } else {
    parts.push("Sem transcrição");
  }
  if (data.materialsCount > 0) {
    parts.push(`${data.materialsCount} ${data.materialsCount === 1 ? "mat." : "mats."}`);
  }
  label.textContent = parts.join(" · ");
  chip.classList.toggle("has-transcription", !!data.hasTranscription);

  const tooltip = data.hasTranscription
    ? `Contexto ativo: Transcrição e ${data.materialsCount} materiais indexados.`
    : `Contexto parcial: Transcrição não encontrada. O tutor usará o título e materiais da aula.`;
  chip.setAttribute("title", tooltip);
}

function openTutorDrawer(video) {
  tutorState.currentVideo = video;
  let drawer = document.getElementById("tutor-drawer");
  if (!drawer) {
    initTutorDrawer(video);
    drawer = document.getElementById("tutor-drawer");
  }
  const bd = document.getElementById("tutor-backdrop");
  if (drawer) {
    drawer.hidden = false;
    drawer.removeAttribute("hidden");
  }
  if (bd) {
    const isDesktop = window.matchMedia("(min-width: 1025px)").matches;
    if (isDesktop) {
      bd.hidden = true;
      bd.setAttribute("hidden", "");
    } else {
      bd.hidden = false;
      bd.removeAttribute("hidden");
    }
  }
  document.body.classList.add("tutor-open");
  tutorState.open = true;
  if (isTutorMobileSheetViewport()) {
    tutorState.mobileSheetState = "docked";
    tutorState.autoExpandedForKeyboard = false;
    if (typeof window.scrollTo === "function") {
      try {
        window.scrollTo({ top: 0, behavior: "instant" });
      } catch {}
    }
    applyTutorMobileSheetState("docked");
    attachTutorMobileSheetObservers();
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        if (tutorState.open && isTutorMobileSheetViewport()) {
          applyTutorMobileSheetState(tutorState.mobileSheetState);
        }
      });
    }
  } else {
    setTutorExpanded(tutorState.expanded);
  }
  if (typeof applyViewModeToDOM === "function") applyViewModeToDOM();

  switchTutorTab(tutorState.activeTab || "chat", video);
  updateTutorContextMeta(video);

  if (tutorState.activeTab === "chat" && window.matchMedia("(min-width: 1025px) and (pointer: fine)").matches) {
    const input = document.getElementById("tutor-input");
    if (input) setTimeout(() => input.focus(), 100);
  }
}

function closeTutorDrawer() {
  const drawer = document.getElementById("tutor-drawer");
  const backdrop = document.getElementById("tutor-backdrop");
  if (drawer) {
    drawer.hidden = true;
    drawer.setAttribute("hidden", "");
  }
  if (backdrop) {
    backdrop.hidden = true;
    backdrop.setAttribute("hidden", "");
  }
  document.body.classList.remove("tutor-open", "tutor-expanded");
  tutorState.open = false;
  tutorState.mobileSheetState = "docked";
  tutorState.autoExpandedForKeyboard = false;
  detachTutorMobileSheetObservers();
  clearTutorMobileSheetStyles();
  if (typeof applyViewModeToDOM === "function") applyViewModeToDOM();
}

function toggleTutorDrawer(video) {
  if (tutorState.open) {
    closeTutorDrawer();
  } else {
    openTutorDrawer(video);
  }
}


// ---------- Feedback do Tutor: erros/avisos/sucesso/carregando ----------
// Converte qualquer falha (rede, HTTP, provedor) em uma mensagem amigável,
// sem expor detalhes técnicos nem configuração interna. O texto bruto fica
// só no console.
const TUTOR_SETTINGS_ACTION = { label: "Configurar Tutor AI", href: "#/settings/ia" };

function classifyTutorError(err) {
  const raw = String((err && err.message) || "");
  const code = err && err.code;
  const status = Number(err && err.status) || 0;
  if (code === "no_provider" || /nenhum provedor/i.test(raw)) {
    return {
      kind: "warning",
      title: "Tutor AI indisponível",
      text: "O Tutor AI ainda não está configurado. Para começar a utilizá-lo, configure um provedor de inteligência artificial nas configurações do sistema.",
      action: TUTOR_SETTINGS_ACTION,
      retryable: false,
    };
  }
  if (
    code === "admin_required" ||
    (status === 403 && /acesso administrativo|localhost|lp_admin_token|admin/i.test(raw)) ||
    /acesso administrativo restrito|lp_admin_token/i.test(raw)
  ) {
    return {
      kind: "error",
      title: "Acesso remoto bloqueado",
      text: "Esta operação está restrita ao acesso local ou autenticado. Use o endereço seguro HTTPS configurado no servidor ou libere o acesso administrativo.",
      retryable: false,
    };
  }
  if (status === 403 || /\b403\b|forbidden/i.test(raw)) {
    return {
      kind: "error",
      title: "Acesso recusado pelo provedor",
      text: "O provedor de IA recusou a solicitação. Verifique as permissões da chave de API e o modelo selecionado.",
      action: { label: "Revisar provedor", href: TUTOR_SETTINGS_ACTION.href },
      retryable: false,
    };
  }
  if (status === 401 || /\b401\b|unauthori[sz]ed|invalid.*(api|key)|api key/i.test(raw)) {
    return {
      kind: "error",
      title: "API Key inválida",
      text: "O provedor de IA recusou a autenticação. Verifique se a chave de acesso está correta e tente novamente.",
      action: { label: "Revisar provedor", href: TUTOR_SETTINGS_ACTION.href },
      retryable: false,
    };
  }
  if (status === 429 || /\b429\b|rate.?limit|quota|too many/i.test(raw)) {
    return {
      kind: "warning",
      title: "Limite temporário atingido",
      text: "O provedor de IA atingiu o limite de uso no momento. Aguarde alguns instantes e tente novamente.",
      retryable: true,
    };
  }
  if (status === 502 || status === 503 || /\b(502|503)\b|bad gateway|service unavailable|upstream|overloaded/i.test(raw)) {
    return {
      kind: "warning",
      title: "Provedor temporariamente instável",
      text: "O serviço de IA apresentou uma instabilidade momentânea. Tente novamente em instantes ou troque de modelo nas configurações.",
      action: { label: "Revisar provedor", href: TUTOR_SETTINGS_ACTION.href },
      retryable: true,
    };
  }
  if (/failed to fetch|networkerror|network|erro de conexão|econn|enotfound|fetch/i.test(raw) || (err && err.name === "TypeError")) {
    return {
      kind: "error",
      title: "Sem conexão com o Tutor AI",
      text: "Não conseguimos falar com o serviço de IA. Verifique sua conexão e tente novamente.",
      retryable: true,
    };
  }
  if (/timeout|timed out|tempo/i.test(raw) || status === 408 || status === 504) {
    return {
      kind: "warning",
      title: "O Tutor AI demorou a responder",
      text: "A resposta levou mais tempo que o esperado. Tente enviar a pergunta novamente.",
      retryable: true,
    };
  }
  return {
    kind: "error",
    title: "Não foi possível obter a resposta",
    text: "Algo deu errado ao consultar o Tutor AI. Tente novamente em instantes; se o problema continuar, revise o provedor de IA nas configurações.",
    action: { label: "Abrir configurações de IA", href: TUTOR_SETTINGS_ACTION.href },
    retryable: true,
  };
}

const TUTOR_FEEDBACK_ICONS = {
  error: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
  warning: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  success: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
  loading: `<span class="tutor-tool-spinner" aria-hidden="true"></span>`,
};

// kind: error | warning | success | loading
function tutorFeedbackHtml({ kind, title, text, action, retryable }, msgIndex) {
  const role = kind === "error" ? "alert" : "status";
  const body = text ? `<p class="tutor-feedback-text">${escapeHtml(text)}</p>` : "";
  const retryBtn = retryable && Number.isInteger(msgIndex)
    ? `<button type="button" class="tutor-feedback-action tutor-feedback-retry" data-tutor-retry="${msgIndex}">Tentar novamente</button>`
    : "";
  const actLink = action
    ? `<a class="tutor-feedback-action" href="${escapeHtml(action.href)}" data-tutor-settings-link>${escapeHtml(action.label)}</a>`
    : "";
  const actions = (retryBtn || actLink)
    ? `<div class="tutor-feedback-actions">${retryBtn}${actLink}</div>`
    : "";
  return `
    <div class="tutor-feedback tutor-feedback--${kind}" role="${role}">
      <span class="tutor-feedback-icon">${TUTOR_FEEDBACK_ICONS[kind] || ""}</span>
      <div class="tutor-feedback-body">
        <div class="tutor-feedback-title">${escapeHtml(title)}</div>
        ${body}${actions}
      </div>
    </div>`;
}

function tutorLoadingHtml(title) {
  return tutorFeedbackHtml({ kind: "loading", title });
}

function renderTutorMessages(video) {
  const container = document.getElementById("tutor-messages");
  if (!container || !video) return;

  const history = getTutorHistory(video.path);
  if (!history || history.length === 0) {
    container.innerHTML = `
      <div class="tutor-empty-state">
        <div class="tutor-empty-badge">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
            <path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5"/>
          </svg>
        </div>
        <h4 class="tutor-empty-title">Como posso ajudar seus estudos?</h4>
        <p class="tutor-empty-desc">Estou pronto para tirar dúvidas, resumir conteúdos, explicar conceitos difíceis ou analisar comandos desta aula.</p>
        <div class="tutor-suggestions">
          <button type="button" class="tutor-suggestion-pill" data-prompt="Faça um resumo estruturado dos pontos principais desta aula.">
            <span class="tutor-sug-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
                <circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>
              </svg>
            </span>
            <div class="tutor-sug-text">
              <span class="tutor-sug-title">Resumo dos pontos principais</span>
              <span class="tutor-sug-sub">Visão geral dos tópicos abordados</span>
            </div>
            <svg class="tutor-sug-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
          <button type="button" class="tutor-suggestion-pill" data-prompt="Explique o conceito principal ensinado nesta aula com exemplos práticos.">
            <span class="tutor-sug-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </span>
            <div class="tutor-sug-text">
              <span class="tutor-sug-title">Explicar conceito principal</span>
              <span class="tutor-sug-sub">Explicação didática com exemplos práticos</span>
            </div>
            <svg class="tutor-sug-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
          <button type="button" class="tutor-suggestion-pill" data-prompt="Quais são os passos práticos ou códigos ensinados nesta aula?">
            <span class="tutor-sug-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
              </svg>
            </span>
            <div class="tutor-sug-text">
              <span class="tutor-sug-title">Passo a passo ou códigos</span>
              <span class="tutor-sug-sub">Implementação técnica e comandos</span>
            </div>
            <svg class="tutor-sug-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>
      </div>`;
    return;
  }

  let html = "";
  let lastUserText = "";
  for (let i = 0; i < history.length; i++) {
    const msg = history[i];
    if (msg.role === "user") {
      lastUserText = msg.content || "";
      html += `
        <div class="tutor-msg tutor-msg-user">
          <div class="tutor-msg-main">
            <div class="tutor-msg-bubble">${renderMarkdownToHtml(msg.content)}</div>
            <div class="tutor-msg-actions">
              <button type="button" class="tutor-dl-btn" data-tutor-copy="${i}" title="Copiar minha mensagem" aria-label="Copiar mensagem">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copiar</span>
              </button>
            </div>
          </div>
        </div>`;
    } else {
      const formatted = msg.error && msg.errorInfo
        ? tutorFeedbackHtml(msg.errorInfo, i)
        : renderMarkdownToHtml(msg.content);
      const downloadable = !msg.error && msg.content && msg.content.trim()
        && tutorExplicitDownloadRequest(lastUserText);
      html += `
        <div class="tutor-msg tutor-msg-assistant">
          <div class="tutor-avatar" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2l2.4 6.8L21 11l-6.6 2.2L12 20l-2.4-6.8L3 11l6.6-2.2z"/>
            </svg>
          </div>
          <div class="tutor-msg-main">
          <div class="tutor-msg-bubble ${msg.error ? "tutor-msg-feedback" : ""}">
            ${formatted}
          </div>
          ${!msg.error && msg.content ? `
          <div class="tutor-msg-actions">
            <button type="button" class="tutor-dl-btn" data-tutor-copy="${i}" title="Copiar resposta" aria-label="Copiar resposta">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copiar</span>
            </button>
            ${downloadable ? `
            <button type="button" class="tutor-dl-btn" data-tutor-dl="md" data-tutor-msg="${i}" title="Baixar esta resposta em Markdown (.md)" aria-label="Baixar em Markdown">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span>MD</span>
            </button>
            <button type="button" class="tutor-dl-btn" data-tutor-dl="txt" data-tutor-msg="${i}" title="Baixar esta resposta em texto puro (.txt)" aria-label="Baixar em texto puro">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span>TXT</span>
            </button>` : ""}
          </div>` : ""}
          </div>
        </div>`;
    }
  }

  container.innerHTML = html;
  container.scrollTop = container.scrollHeight;
}

function triggerTutorSend(video) {
  const input = document.getElementById("tutor-input");
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  input.style.height = "";
  sendTutorMessage(video, text);
}

async function sendTutorMessage(video, text) {
  if (!video || !text || tutorState.streaming) return;

  const history = getTutorHistory(video.path);
  history.push({ role: "user", content: text });

  const assistantMsg = { role: "assistant", content: "" };
  history.push(assistantMsg);

  renderTutorMessages(video);

  const container = document.getElementById("tutor-messages");
  const sendBtn = document.getElementById("tutor-send-btn");
  const sendIcon = document.getElementById("tutor-send-icon");
  if (sendBtn && sendIcon) {
    sendBtn.classList.add("streaming");
    sendIcon.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="2"/>
      </svg>`;
    sendBtn.title = "Interromper resposta";
  }

  tutorState.streaming = true;
  tutorState.abortController = new AbortController();

  const assistantBubbles = container.querySelectorAll(".tutor-msg-assistant .tutor-msg-bubble");
  const currentBubble = assistantBubbles[assistantBubbles.length - 1];
  if (currentBubble) {
    currentBubble.innerHTML = `<span class="tutor-typing-dots"><span></span><span></span><span></span></span>`;
  }

  try {
    const payload = {
      path: video.path,
      libraryId: video.libId || "",
      messages: history.slice(0, -1).map((m) => ({ role: m.role, content: m.content })),
      stream: true,
    };

    const res = await fetch("/api/tutor/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: tutorState.abortController.signal,
    });

    if (!res.ok) {
      let errDetail = `Erro HTTP ${res.status}`;
      let errCode;
      try {
        const j = await res.json();
        if (j.error) errDetail = j.error;
        errCode = j.code;
      } catch {}
      const httpErr = new Error(errDetail);
      httpErr.status = res.status;
      httpErr.code = errCode;
      throw httpErr;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let accumulatedText = "";
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(":") || !trimmed.startsWith("data:")) continue;
        const dataStr = trimmed.slice(5).trim();
        if (dataStr === "[DONE]") break;

        try {
          const parsed = JSON.parse(dataStr);
          if (parsed.error) {
            const sseErr = new Error(parsed.error);
            sseErr.code = parsed.code;
            sseErr.status = Number(parsed.status) || 0;
            throw sseErr;
          }
          if (parsed.status === "searching") {
            if (currentBubble && !accumulatedText) {
              currentBubble.innerHTML = tutorLoadingHtml("Pesquisando na Web...");
            }
          } else if (parsed.status === "reading") {
            if (currentBubble && !accumulatedText) {
              currentBubble.innerHTML = tutorLoadingHtml("Consultando fontes da Web...");
            }
          } else if (parsed.status === "searching_video") {
            if (currentBubble && !accumulatedText) {
              currentBubble.innerHTML = tutorLoadingHtml("Buscando vídeos recomendados...");
            }
          } else if (parsed.status === "verifying_video") {
            if (currentBubble && !accumulatedText) {
              currentBubble.innerHTML = tutorLoadingHtml("Verificando disponibilidade do vídeo...");
            }
          } else if (parsed.status === "tool_call") {
            if (currentBubble && !accumulatedText) {
              currentBubble.innerHTML = tutorLoadingHtml(parsed.label || "Consultando documentos da aula...");
            }
          } else if (parsed.status === "ocr_page") {
            if (currentBubble && !accumulatedText) {
              currentBubble.innerHTML = tutorLoadingHtml(parsed.label || "Executando OCR na página do PDF...");
            }
          }
          if (parsed.content) {
            accumulatedText += parsed.content;
            assistantMsg.content = accumulatedText;
            if (currentBubble) {
              const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 140;
              currentBubble.innerHTML = renderMarkdownToHtml(accumulatedText) + '<span class="tutor-cursor"></span>';
              if (isNearBottom) {
                container.scrollTop = container.scrollHeight;
              }
            }
          }
        } catch (jsonErr) {
          if (jsonErr.message && !jsonErr.message.includes("JSON")) {
            throw jsonErr;
          }
        }
      }
    }

    // Re-render completo (inclui os botões ⬇ .md/.txt da resposta).
    persistTutorHistory(video.path);
    renderTutorMessages(video);
  } catch (err) {
    if (err.name === "AbortError") {
      if (!assistantMsg.content) {
        assistantMsg.content = "*(Resposta interrompida)*";
      }
    } else {
      console.warn("[TUTOR] falha na resposta:", err);
      const info = classifyTutorError(err);
      assistantMsg.errorInfo = info;
      assistantMsg.content = `${info.title}. ${info.text}`;
      assistantMsg.error = true;
    }
    persistTutorHistory(video.path);
    renderTutorMessages(video);
  } finally {
    tutorState.streaming = false;
    tutorState.abortController = null;
    if (sendBtn && sendIcon) {
      sendBtn.classList.remove("streaming");
      sendIcon.innerHTML = `
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="22" y1="2" x2="11" y2="13"></line>
          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>`;
      sendBtn.title = "Enviar pergunta";
    }
    const input = document.getElementById("tutor-input");
    if (input) input.focus();
  }
}

function stopTutorStreaming() {
  if (tutorState.abortController) {
    tutorState.abortController.abort();
    tutorState.streaming = false;
  }
}

window.TUTOR_ICONS = TUTOR_ICONS;
window.tutorState = tutorState;
window.setTutorExpanded = setTutorExpanded;
window.isTutorMobileSheetViewport = isTutorMobileSheetViewport;
window.measureTutorMobileSheetMetrics = measureTutorMobileSheetMetrics;
window.computeTutorSheetSnapDecision = computeTutorSheetSnapDecision;
window.applyTutorMobileSheetState = applyTutorMobileSheetState;
window.syncTutorMobileSheetForViewport = syncTutorMobileSheetForViewport;
window.classifyTutorError = classifyTutorError;
window.tutorFeedbackHtml = tutorFeedbackHtml;
window.renderMarkdownToHtml = renderMarkdownToHtml;
window.getTutorHistory = getTutorHistory;
window.getTutorQuizState = getTutorQuizState;
window.getTutorFlashcardsState = getTutorFlashcardsState;
window.persistTutorHistory = persistTutorHistory;
window.persistTutorQuiz = persistTutorQuiz;
window.persistTutorFlashcards = persistTutorFlashcards;
window.getTutorFlashcardsState = getTutorFlashcardsState;
window.openTutorDrawer = openTutorDrawer;
window.closeTutorDrawer = closeTutorDrawer;
window.toggleTutorDrawer = toggleTutorDrawer;
window.renderTutorMessages = renderTutorMessages;
window.sendTutorMessage = sendTutorMessage;
window.handleVideoCardAlternative = handleVideoCardAlternative;

// Monitora eventos do player do YouTube para detectar e substituir automaticamente vídeos indisponíveis
if (typeof window !== "undefined" && !window._tutorYtListenerInstalled) {
  window._tutorYtListenerInstalled = true;
  window.addEventListener("message", (event) => {
    try {
      if (!event.origin || (!event.origin.includes("youtube.com") && !event.origin.includes("youtube-nocookie.com"))) {
        return;
      }
      let data = event.data;
      if (typeof data === "string") {
        try { data = JSON.parse(data); } catch {}
      }
      if (!data) return;

      // Códigos de erro do YouTube:
      // 100: vídeo removido ou privado
      // 101/150: incorporação bloqueada pelo proprietário
      // 2/5: erro de parâmetros ou player HTML5
      const isError = data.event === "onError" || (data.info && [2, 5, 100, 101, 150].includes(Number(data.info)));
      if (isError) {
        const iframes = document.querySelectorAll(".tutor-video-iframe");
        for (const ifr of iframes) {
          if (ifr.contentWindow === event.source) {
            const card = ifr.closest(".tutor-video-card");
            if (card && !card.dataset.replacing) {
              card.dataset.replacing = "true";
              const currentId = card.dataset.videoId || "";
              const topic = card.dataset.topic || (tutorState.currentVideo ? lessonTitle(tutorState.currentVideo) : "");
              const titleEl = card.querySelector(".tutor-video-title");
              if (titleEl) {
                titleEl.innerHTML = `<span style="color:#f87171">⚠️ Vídeo indisponível — substituindo automaticamente...</span>`;
              }
              handleVideoCardAlternative(card, currentId, topic).finally(() => {
                delete card.dataset.replacing;
              });
              break;
            }
          }
        }
      }
    } catch {}
  });
}
