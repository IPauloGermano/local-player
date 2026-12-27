// Settings — arquitetura de informação editorial, tokens semânticos e acessibilidade WCAG

const LP_ICONS = {
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  keyboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01M10 14h4"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>',
  database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>',
  activity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
  fileText: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
};

function lpIcon(name, size = 16) {
  const svg = LP_ICONS[name] || LP_ICONS.info;
  return `<span style="display:inline-flex;width:${size}px;height:${size}px;flex:none;" aria-hidden="true">${svg}</span>`;
}

// ---------- Feedback e Estado de Alterações ----------

let toastTimer = null;
let subtitleGenerateEnabled = false;

const settingsDirty = {
  active: false,
  resetFn: null,
};

function clearSettingsDirty() {
  settingsDirty.active = false;
  settingsDirty.resetFn = null;
  document.querySelectorAll(".settings-dirty-pill").forEach((el) => {
    el.hidden = true;
  });
}

function markSettingsDirty(resetFn) {
  settingsDirty.active = true;
  if (typeof resetFn === "function") settingsDirty.resetFn = resetFn;
  document.querySelectorAll(".settings-dirty-pill").forEach((el) => {
    el.hidden = false;
  });
}

function confirmLeaveDirty() {
  if (!settingsDirty.active) return Promise.resolve(true);
  return new Promise((resolve) => {
    openConfirmDialog({
      title: "Descartar alterações não salvas?",
      message: "Existem alterações pendentes nesta seção que ainda não foram aplicadas. Deseja descartá-las e mudar de página?",
      confirmLabel: "Descartar e sair",
      cancelLabel: "Continuar editando",
      danger: true,
      onConfirm: () => {
        if (typeof settingsDirty.resetFn === "function") {
          try { settingsDirty.resetFn(); } catch {}
        }
        clearSettingsDirty();
        resolve(true);
      },
      onCancel: () => resolve(false),
    });
  });
}

async function withBusyButton(btn, busyText, fn) {
  if (!btn || btn.disabled) return;
  const origHtml = btn.innerHTML;
  btn.disabled = true;
  btn.setAttribute("aria-busy", "true");
  if (busyText) btn.textContent = busyText;
  try {
    return await fn();
  } finally {
    btn.disabled = false;
    btn.removeAttribute("aria-busy");
    btn.innerHTML = origHtml;
  }
}

function showSettingsToast(msg, isError = false) {
  let toast = document.getElementById("settings-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "settings-toast";
    toast.className = "settings-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }
  toast.className = `settings-toast ${isError ? "is-error" : ""}`;
  toast.innerHTML = `<span class="settings-toast-icon">${lpIcon(isError ? "alert" : "check", 15)}</span><span>${escapeHtml(msg)}</span>`;
  requestAnimationFrame(() => toast.classList.add("is-visible"));
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2600);
}

// ---------- Atalhos ----------

function startCapture(action) {
  stopCapture();
  const row = document.querySelector(`.shortcut-row[data-action="${action}"]`);
  const key = row ? row.querySelector(".shortcut-key") : null;
  if (row) row.classList.add("capturing");
  if (key) key.textContent = "Pressione…";
  const msg = document.querySelector(".shortcut-msg");
  if (msg) {
    msg.className = "shortcut-msg";
    msg.textContent = `Capturando atalho para "${SHORTCUT_LABELS[action]}". Pressione a nova tecla (Esc para cancelar).`;
  }
  const handler = (event) => {
    if (!captureState) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") {
      stopCapture();
      return;
    }
    const token = shortcutKeyToAction(event);
    if (!token) {
      if (msg) {
        msg.className = "shortcut-msg error";
        msg.textContent = "Tecla não suportada. Use letras, números, setas ou espaço.";
      }
      return;
    }
    const current = getShortcuts();
    const conflictAction = Object.keys(current).find((a) => a !== action && current[a] === token);
    if (conflictAction) {
      if (msg) {
        msg.className = "shortcut-msg error";
        msg.textContent = `A tecla ${shortcutLabel(token)} já está em uso por "${SHORTCUT_LABELS[conflictAction]}".`;
      }
      return;
    }
    current[action] = token;
    saveShortcuts(current);
    stopCapture();
    renderSettingsShortcutsRefresh();
    if (msg) {
      msg.className = "shortcut-msg";
      msg.textContent = `Atalho de "${SHORTCUT_LABELS[action]}" atualizado para ${shortcutLabel(token)}.`;
    }
    showSettingsToast("Atalho atualizado");
  };
  captureState = { action, handler };
  document.addEventListener("keydown", handler, true);
}

function stopCapture() {
  if (!captureState) return;
  if (captureState.handler) {
    document.removeEventListener("keydown", captureState.handler, true);
  }
  captureState = null;
  document.querySelectorAll(".shortcut-row.capturing").forEach((r) => r.classList.remove("capturing"));
  renderSettingsShortcutsRefresh();
}

function renderSettingsShortcutsRefresh() {
  const shortcuts = getShortcuts();
  document.querySelectorAll(".shortcut-row").forEach((row) => {
    const action = row.dataset.action;
    const key = row.querySelector(".shortcut-key");
    if (action && key) key.textContent = shortcutLabel(shortcuts[action]);
  });
}

// ---------- Arquitetura de Navegação & Busca de Configurações ----------

const SETTINGS_CATS = [
  { id: "geral", group: "Aplicação", label: "Geral", icon: "sliders", desc: "Comportamento inicial, integração ao sistema e encerramento automático" },
  { id: "reproducao", group: "Aplicação", label: "Reprodução", icon: "play", desc: "Velocidade padrão, limpeza de voz e controles do leitor" },
  { id: "atalhos", group: "Aplicação", label: "Atalhos", icon: "keyboard", desc: "Comandos de teclado do player" },
  { id: "bibliotecas", group: "Conteúdo", label: "Bibliotecas", icon: "folder", desc: "Pastas de cursos no pendrive ou armazenamento local" },
  { id: "ia", group: "Inteligência Artificial", label: "IA, Tutor & OCR", icon: "cpu", desc: "Tutor IA, leitura OCR de PDFs, transcrição Whisper, tradução e provedores" },
  { id: "dados", group: "Sistema", label: "Armazenamento e Dados", icon: "database", desc: "Uso de disco, workspace de legendas, caches e reset de progresso" },
  { id: "diagnostico", group: "Sistema", label: "Sistema e Diagnóstico", icon: "activity", desc: "Hardware, disponibilidade real, fila de legendas e logs" },
];

const SETTINGS_SEARCH_INDEX = [
  { cat: "geral", title: "Módulos recolhidos ao abrir", keywords: "geral modulos accordion abrir curso", path: "Geral" },
  { cat: "geral", title: "Atalho na área de trabalho", keywords: "atalho icone desktop electron", path: "Geral" },
  { cat: "geral", title: "Suspensão por inatividade (TV Box)", keywords: "idle inatividade suspender economia servidor", path: "Geral" },
  { cat: "reproducao", title: "Velocidade padrão do vídeo", keywords: "velocidade speed playback 1x 1.5x 2x", path: "Reprodução" },
  { cat: "reproducao", title: "Redução de reverberação (Limpar voz)", keywords: "dereverb audio voz eco filtro", path: "Reprodução" },
  { cat: "reproducao", title: "Avanço automático e cabeçalho dinâmico", keywords: "autoplay proxima aula cabecalho header", path: "Reprodução" },
  { cat: "atalhos", title: "Personalizar atalhos de teclado", keywords: "tecla atalho play pause seta tela cheia", path: "Atalhos" },
  { cat: "bibliotecas", title: "Adicionar, editar ou reescanear bibliotecas", keywords: "biblioteca pasta pendrive usb vfat cursos rescan", path: "Bibliotecas" },
  { cat: "ia", subtab: "overview", title: "Visão Geral da IA", keywords: "ia resumo hardware pipeline status", path: "IA · Visão Geral" },
  { cat: "ia", subtab: "tutor", title: "Tutor IA (Chat e Prompt)", keywords: "tutor chat professor prompt temperatura tool calling", path: "IA · Tutor IA" },
  { cat: "ia", subtab: "tutor", targetId: "ai-ocr-section", title: "Documentos & OCR de PDFs", keywords: "ocr pdf tesseract por eng spa pdftoppm pdfjs vlm docling escaneado", path: "IA · Documentos & OCR" },
  { cat: "ia", subtab: "transcription", title: "Transcrição Whisper & Legendas Automáticas", keywords: "whisper transcricao legendas vtt audio ffmpeg", path: "IA · Transcrição" },
  { cat: "ia", subtab: "translation", title: "Tradução Automática de Legendas", keywords: "traducao idiomas lote glossario cc", path: "IA · Tradução" },
  { cat: "ia", subtab: "providers", title: "Provedores LLM & Chaves de API", keywords: "ollama lmstudio openrouter openai api key endpoint", path: "IA · Provedores LLM" },
  { cat: "ia", subtab: "models", title: "Modelos Locais (.bin) & Binários", keywords: "modelos whisper ggml tiny base small pasta bin", path: "IA · Modelos" },
  { cat: "ia", subtab: "skills", title: "Skills e Otimizadores de Contexto", keywords: "skills caveman rtk headroom adhd tokens", path: "IA · Skills" },
  { cat: "ia", subtab: "advanced", title: "Avançado IA (Threads, Concorrência, VAD)", keywords: "avancado threads vad silero timeout limpar legendas", path: "IA · Avançado" },
  { cat: "dados", title: "Workspace de legendas e caches", keywords: "workspace espaco disco armazenamento cache transcode", path: "Armazenamento e Dados" },
  { cat: "dados", targetId: "clear-all-progress", title: "Zona Crítica: Apagar todo progresso", keywords: "apagar resetar zerar progresso critico", path: "Armazenamento e Dados" },
  { cat: "diagnostico", title: "Hardware, Bibliotecas e Logs ao vivo", keywords: "diagnostico ram cpu arquitetura logs erros fila", path: "Sistema e Diagnóstico" },
];

function parseSettingsRoute() {
  const hash = (window.location.hash || "#/settings").replace(/^#/, "");
  const parts = hash.split("/").filter(Boolean); // ["settings", cat, sub]
  let cat = parts[1] && SETTINGS_CATS.some((c) => c.id === parts[1]) ? parts[1] : "geral";
  const sub = parts[2] || "";
  if (cat === "ia" && sub) {
    if (sub === "ocr") {
      aiState.tab = "tutor";
      aiState.subTarget = "ai-ocr-section";
    } else if (AI_TABS.some((t) => t.id === sub)) {
      aiState.tab = sub;
      aiState.subTarget = null;
    }
  } else if (parts[1] === "dados" && sub === "critico") {
    aiState.subTarget = "clear-all-progress";
  }
  return cat;
}

function lpDirtySaveBar({ saveId, saveLabel = "Salvar", resetId, resetLabel, extraHtml = "" }) {
  return `
    <div class="settings-save-bar">
      <button class="btn btn--primary" id="${saveId}" type="button">${saveLabel}</button>
      ${resetId ? `<button class="btn btn--secondary" id="${resetId}" type="button">${resetLabel}</button>` : ""}
      ${extraHtml}
      <span class="settings-dirty-pill" hidden>${lpIcon("alert", 13)} Alterações não salvas</span>
    </div>`;
}

function renderSettings(app) {
  stopCapture();
  clearSettingsDirty();
  const activeCat = parseSettingsRoute();

  const groups = [];
  for (const cat of SETTINGS_CATS) {
    let g = groups.find((x) => x.name === cat.group);
    if (!g) {
      g = { name: cat.group, items: [] };
      groups.push(g);
    }
    g.items.push(cat);
  }

  const navHtml = groups.map((g) => `
    <div class="settings-nav-group-title">${g.name}</div>
    ${g.items.map((c) => `
      <a href="#/settings/${c.id}" class="settings-nav-item ${c.id === activeCat ? "is-active" : ""}" data-cat="${c.id}" ${c.id === activeCat ? 'aria-current="page"' : ""}>
        <span class="settings-nav-icon">${lpIcon(c.icon, 16)}</span>
        <span>${c.label}</span>
      </a>
    `).join("")}
  `).join("");

  app.innerHTML = `
    <section class="settings-shell">
      <header class="settings-header">
        <div class="settings-header-main">
          <h1 class="settings-title">
            <span class="settings-title-icon">${lpIcon("settings", 22)}</span>
            <span>Configurações</span>
          </h1>
          <p class="settings-subtitle">Gerencie reprodução, bibliotecas de cursos, Tutor IA, OCR de documentos e saúde do sistema.</p>
        </div>
        <a href="#/" class="settings-back-btn" id="settings-back-home">
          ${lpIcon("arrowLeft", 15)}
          <span>Voltar aos cursos</span>
        </a>
      </header>
      <div class="settings-layout">
        <aside class="settings-rail" aria-label="Navegação das configurações">
          <div class="settings-search-box">
            <span class="settings-search-icon">${lpIcon("search", 15)}</span>
            <input class="settings-search-input" id="settings-filter" type="search" placeholder="Buscar ajuste (OCR, RAM…)" aria-label="Buscar configurações" autocomplete="off">
          </div>
          <div class="settings-search-results" id="settings-search-results" role="listbox" hidden></div>
          <nav class="settings-nav" id="settings-nav" aria-label="Categorias">
            ${navHtml}
          </nav>
        </aside>
        <main class="settings-content" id="settings-main" aria-live="polite"></main>
      </div>
    </section>
  `;

  bindSettingsShell(app, activeCat);
  renderSettingsCategory(activeCat);
}

function bindSettingsShell(app, activeCat) {
  const nav = document.getElementById("settings-nav");
  if (nav) {
    nav.addEventListener("click", async (e) => {
      const link = e.target.closest(".settings-nav-item");
      if (!link) return;
      const targetCat = link.dataset.cat;
      if (!targetCat || targetCat === activeCat) return;
      e.preventDefault();
      if (!(await confirmLeaveDirty())) return;
      window.location.hash = `#/settings/${targetCat}`;
    });
  }

  const backHome = document.getElementById("settings-back-home");
  if (backHome) {
    backHome.addEventListener("click", async (e) => {
      if (!settingsDirty.active) return;
      e.preventDefault();
      if (await confirmLeaveDirty()) {
        window.location.hash = "#/";
      }
    });
  }

  const filterInput = document.getElementById("settings-filter");
  const resultsEl = document.getElementById("settings-search-results");
  if (filterInput && resultsEl) {
    const normalize = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    const jumpToHit = async (hit) => {
      if (!(await confirmLeaveDirty())) return;
      filterInput.value = "";
      resultsEl.hidden = true;
      resultsEl.innerHTML = "";
      if (hit.cat === "ia" && hit.subtab) {
        aiState.tab = hit.subtab;
        aiState.subTarget = hit.targetId || null;
        const hashTarget = hit.targetId === "ai-ocr-section" ? "ia/ocr" : `ia/${hit.subtab}`;
        const nextHash = `#/settings/${hashTarget}`;
        if (window.location.hash === nextHash) {
          renderSettingsCategory("ia");
        } else {
          window.location.hash = nextHash;
        }
      } else {
        aiState.subTarget = hit.targetId || null;
        const nextHash = `#/settings/${hit.cat}`;
        if (window.location.hash === nextHash) {
          renderSettingsCategory(hit.cat);
        } else {
          window.location.hash = nextHash;
        }
      }
    };

    filterInput.addEventListener("input", () => {
      const q = normalize(filterInput.value.trim());
      if (!q) {
        resultsEl.hidden = true;
        resultsEl.innerHTML = "";
        return;
      }
      const matches = SETTINGS_SEARCH_INDEX.filter((item) =>
        normalize(`${item.title} ${item.keywords} ${item.path}`).includes(q)
      ).slice(0, 7);

      resultsEl.hidden = false;
      if (!matches.length) {
        resultsEl.innerHTML = '<p class="settings-search-empty">Nenhum ajuste encontrado.</p>';
        return;
      }
      resultsEl.innerHTML = matches.map((m, idx) => `
        <button type="button" class="settings-search-hit" role="option" data-hit-idx="${idx}">
          <span class="settings-search-hit-title">${escapeHtml(m.title)}</span>
          <span class="settings-search-hit-path">${escapeHtml(m.path)}</span>
        </button>
      `).join("");
      resultsEl.querySelectorAll(".settings-search-hit").forEach((btn) => {
        btn.addEventListener("click", () => jumpToHit(matches[Number(btn.dataset.hitIdx)]));
      });
    });

    filterInput.addEventListener("keydown", (e) => {
      const hits = [...resultsEl.querySelectorAll(".settings-search-hit")];
      if (e.key === "Escape") {
        filterInput.value = "";
        resultsEl.hidden = true;
        return;
      }
      if (e.key === "ArrowDown" && hits.length) {
        e.preventDefault();
        hits[0].focus();
      } else if (e.key === "Enter" && hits.length) {
        e.preventDefault();
        hits[0].click();
      }
    });

    resultsEl.addEventListener("keydown", (e) => {
      const hits = [...resultsEl.querySelectorAll(".settings-search-hit")];
      const cur = hits.indexOf(document.activeElement);
      if (e.key === "ArrowDown" && hits.length) {
        e.preventDefault();
        hits[(cur + 1) % hits.length].focus();
      } else if (e.key === "ArrowUp" && hits.length) {
        e.preventDefault();
        if (cur <= 0) filterInput.focus();
        else hits[cur - 1].focus();
      } else if (e.key === "Escape") {
        resultsEl.hidden = true;
        filterInput.focus();
      }
    });
  }

  // Fallback para atalho de linha no mobile (sem causar double-toggle)
  const navBar = document.getElementById("settings-nav");
  if (navBar) {
    const activeLink = navBar.querySelector(".is-active");
    if (activeLink && window.innerWidth <= 920) {
      try { activeLink.scrollIntoView({ block: "nearest", inline: "center" }); } catch {}
    }
  }
}

function renderSettingsCategory(catId) {
  const main = document.getElementById("settings-main");
  if (!main) return;
  clearSettingsDirty();

  switch (catId) {
    case "geral":
      main.innerHTML = renderSettingsGeral();
      bindSettingsGeral();
      break;
    case "reproducao":
      main.innerHTML = renderSettingsReproducao();
      bindSettingsReproducao();
      break;
    case "atalhos":
      main.innerHTML = renderSettingsAtalhos();
      bindSettingsAtalhos();
      break;
    case "bibliotecas":
      main.innerHTML = renderSettingsBibliotecas();
      bindSettingsBibliotecas();
      break;
    case "ia":
      main.innerHTML = renderSettingsIA();
      bindSettingsIA();
      break;
    case "dados":
      main.innerHTML = renderSettingsDados();
      bindSettingsDados();
      break;
    case "diagnostico":
      main.innerHTML = renderSettingsDiagnostico();
      bindSettingsDiagnostico();
      break;
  }

  if (aiState.subTarget && catId !== "ia") {
    const targetId = aiState.subTarget;
    aiState.subTarget = null;
    requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (el) {
        try { el.scrollIntoView({ behavior: "smooth", block: "center" }); } catch {}
      }
    });
  }
}

// ---------- Geral ----------

function renderSettingsGeral() {
  const settings = getSettings();
  return `
    <div class="settings-section">
      <div class="settings-card-head">
        <div>
          <h2 class="settings-section-heading">Experiência do Curso</h2>
          <p class="settings-section-desc">Preferências aplicadas imediatamente ao navegar pelos cursos.</p>
        </div>
        <span class="lp-badge lp-badge--ok">Aplicação imediata</span>
      </div>
      <div class="settings-row settings-row--interactive" id="close-modules-row">
        <div class="settings-row-text">
          <div class="settings-row-title"><label for="toggle-close-modules" style="cursor:pointer;">Módulos recolhidos ao abrir um curso</label></div>
          <div class="settings-row-desc">Mantém os módulos fechados por padrão na lista de aulas. Só o módulo selecionado é expandido.</div>
        </div>
        <div class="settings-row-control">
          <button class="switch ${settings.startModulesClosed ? "on" : ""}" id="toggle-close-modules" type="button" role="switch" aria-checked="${settings.startModulesClosed}">
            <span class="switch-track"></span>
            <span class="switch-thumb"></span>
          </button>
        </div>
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-card-head">
        <div>
          <h2 class="settings-section-heading">Atalho na área de trabalho</h2>
          <p class="settings-section-desc" id="shortcut-status-desc">Verificando disponibilidade no ambiente atual…</p>
        </div>
      </div>
      <div class="settings-actions">
        <button class="btn btn--secondary" id="btn-create-shortcut" type="button" disabled>Criar atalho</button>
        <button class="btn btn--secondary" id="btn-remove-shortcut" type="button" style="display:none">Remover atalho</button>
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-card-head">
        <div>
          <h2 class="settings-section-heading">Economia de Energia (TV Box / Desktop)</h2>
          <p class="settings-section-desc">Interrompe o processo do servidor se nenhuma página ou download estiver ativo durante o tempo definido.</p>
        </div>
      </div>
      <div class="settings-row">
        <div class="settings-row-text">
          <div class="settings-row-title"><label for="select-idle-timeout">Suspender servidor após inatividade</label></div>
          <div class="settings-row-desc" id="idle-status-desc">Carregando configuração atual…</div>
        </div>
        <div class="settings-row-control">
          <select id="select-idle-timeout" class="settings-select" aria-describedby="idle-status-desc" disabled>
            <option value="0">Nunca (Sempre ativo)</option>
            <option value="5">5 minutos</option>
            <option value="10">10 minutos</option>
            <option value="15">15 minutos</option>
            <option value="30">30 minutos</option>
            <option value="60">1 hora</option>
          </select>
        </div>
      </div>
    </div>`;
}

function bindSettingsGeral() {
  const row = document.getElementById("close-modules-row");
  const sw = document.getElementById("toggle-close-modules");
  const toggleModules = () => {
    const next = !getSettings().startModulesClosed;
    setSetting("startModulesClosed", next);
    if (sw) {
      sw.classList.toggle("on", next);
      sw.setAttribute("aria-checked", String(next));
    }
    showSettingsToast(next ? "Módulos iniciarão recolhidos" : "Módulos iniciarão expandidos");
  };
  if (row) {
    row.addEventListener("click", (e) => {
      if (e.target.closest("label") && e.target !== sw) return;
      toggleModules();
    });
  }

  const shortcutDesc = document.getElementById("shortcut-status-desc");
  const btnCreate = document.getElementById("btn-create-shortcut");
  const btnRemove = document.getElementById("btn-remove-shortcut");

  async function refreshShortcutStatus() {
    try {
      const res = await fetch("/api/system/shortcut");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Indisponível");
      if (data.exists) {
        shortcutDesc.textContent = "Atalho ativo na área de trabalho deste dispositivo.";
        btnCreate.style.display = "none";
        btnRemove.style.display = "inline-flex";
        btnRemove.disabled = false;
      } else {
        shortcutDesc.textContent = "Nenhum atalho encontrado na área de trabalho.";
        btnCreate.style.display = "inline-flex";
        btnCreate.disabled = false;
        btnRemove.style.display = "none";
      }
    } catch {
      shortcutDesc.textContent = "Gerenciamento de atalho indisponível no modo servidor headless.";
      btnCreate.disabled = true;
      btnRemove.style.display = "none";
    }
  }

  if (btnCreate) {
    btnCreate.addEventListener("click", () => withBusyButton(btnCreate, "Criando…", async () => {
      const res = await fetch("/api/system/shortcut", { method: "POST" });
      if (res.ok) {
        showSettingsToast("Atalho criado com sucesso!");
        await refreshShortcutStatus();
      } else {
        const d = await res.json().catch(() => ({}));
        showSettingsToast(d.error || "Não foi possível criar atalho", true);
      }
    }));
  }

  if (btnRemove) {
    btnRemove.addEventListener("click", () => withBusyButton(btnRemove, "Removendo…", async () => {
      const res = await fetch("/api/system/shortcut", { method: "DELETE" });
      if (res.ok) {
        showSettingsToast("Atalho removido");
        await refreshShortcutStatus();
      } else {
        showSettingsToast("Erro ao remover atalho", true);
      }
    }));
  }

  refreshShortcutStatus();

  const selectIdle = document.getElementById("select-idle-timeout");
  const idleDesc = document.getElementById("idle-status-desc");

  async function loadIdleTimeout() {
    try {
      const res = await fetch("/api/system/idle");
      const data = await res.json();
      if (!res.ok) throw new Error("fail");
      const mins = Number(data.idleTimeoutMinutes) || 0;
      selectIdle.value = String(mins);
      selectIdle.disabled = false;
      idleDesc.textContent = mins === 0
        ? "Modo sempre ligado ativo — ideal para serviços contínuos na TV Box."
        : `O servidor será suspenso após ${mins} minuto(s) sem requisições.`;
    } catch {
      idleDesc.textContent = "Não foi possível consultar o temporizador no servidor.";
    }
  }

  if (selectIdle) {
    selectIdle.addEventListener("change", async () => {
      const minutes = parseInt(selectIdle.value, 10) || 0;
      selectIdle.disabled = true;
      try {
        const res = await fetch("/api/system/idle", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ minutes }),
        });
        if (!res.ok) throw new Error("fail");
        idleDesc.textContent = minutes === 0
          ? "Modo sempre ligado ativo — ideal para serviços contínuos na TV Box."
          : `O servidor será suspenso após ${minutes} minuto(s) sem requisições.`;
        showSettingsToast("Economia de energia atualizada");
      } catch {
        showSettingsToast("Falha ao atualizar inatividade", true);
        await loadIdleTimeout();
      } finally {
        selectIdle.disabled = false;
      }
    });
  }

  loadIdleTimeout();
}

// ---------- Reprodução ----------

function renderSettingsReproducao() {
  const defaultSpeed = Number(localStorage.getItem("course-player-default-speed")) || 1;
  const dereverbOn = localStorage.getItem("course-player-dereverb") === "1";
  const autoplayOn = localStorage.getItem("course-player-autoplay") !== "0";
  const dynHeaderOn = localStorage.getItem("course-player-dynamic-header") === "1";

  return `
    <div class="settings-section">
      <div class="settings-card-head">
        <div>
          <h2 class="settings-section-heading">Reprodução e Áudio</h2>
          <p class="settings-section-desc">Preferências aplicadas automaticamente ao player de vídeo.</p>
        </div>
        <span class="lp-badge lp-badge--ok">Aplicação imediata</span>
      </div>

      <div class="settings-row">
        <div class="settings-row-text">
          <div class="settings-row-title"><label for="default-speed">Velocidade padrão</label></div>
          <div class="settings-row-desc">Velocidade inicial usada ao abrir qualquer aula em vídeo.</div>
        </div>
        <div class="settings-row-control">
          <select id="default-speed" class="settings-select">
            <option value="0.75" ${defaultSpeed === 0.75 ? "selected" : ""}>0.75x</option>
            <option value="1" ${defaultSpeed === 1 ? "selected" : ""}>1x (Normal)</option>
            <option value="1.25" ${defaultSpeed === 1.25 ? "selected" : ""}>1.25x</option>
            <option value="1.5" ${defaultSpeed === 1.5 ? "selected" : ""}>1.5x</option>
            <option value="1.75" ${defaultSpeed === 1.75 ? "selected" : ""}>1.75x</option>
            <option value="2" ${defaultSpeed === 2 ? "selected" : ""}>2x</option>
          </select>
        </div>
      </div>

      <div class="settings-row settings-row--interactive">
        <div class="settings-row-text">
          <div class="settings-row-title"><label for="toggle-dereverb" style="cursor:pointer;">Limpar voz por padrão (Redução de reverberação)</label></div>
          <div class="settings-row-desc">Aplica filtro de voz via Web Audio nas aulas gravadas com eco. Desative se notar consumo extra de CPU na TV Box.</div>
        </div>
        <div class="settings-row-control">
          <button class="switch ${dereverbOn ? "on" : ""}" id="toggle-dereverb" type="button" role="switch" aria-checked="${dereverbOn}">
            <span class="switch-track"></span>
            <span class="switch-thumb"></span>
          </button>
        </div>
      </div>

      <div class="settings-row settings-row--interactive">
        <div class="settings-row-text">
          <div class="settings-row-title"><label for="toggle-autoplay" style="cursor:pointer;">Avanço automático entre aulas</label></div>
          <div class="settings-row-desc">Inicia automaticamente a próxima aula do módulo quando o vídeo atual terminar.</div>
        </div>
        <div class="settings-row-control">
          <button class="switch ${autoplayOn ? "on" : ""}" id="toggle-autoplay" type="button" role="switch" aria-checked="${autoplayOn}">
            <span class="switch-track"></span>
            <span class="switch-thumb"></span>
          </button>
        </div>
      </div>

      <div class="settings-row settings-row--interactive">
        <div class="settings-row-text">
          <div class="settings-row-title"><label for="toggle-dynamic-header" style="cursor:pointer;">Cabeçalho dinâmico no leitor</label></div>
          <div class="settings-row-desc">Oculta automaticamente a barra superior ao rolar materiais/aulas para ampliar a área útil de estudo.</div>
        </div>
        <div class="settings-row-control">
          <button class="switch ${dynHeaderOn ? "on" : ""}" id="toggle-dynamic-header" type="button" role="switch" aria-checked="${dynHeaderOn}">
            <span class="switch-track"></span>
            <span class="switch-thumb"></span>
          </button>
        </div>
      </div>
    </div>`;
}

function bindSettingsReproducao() {
  const speedSel = document.getElementById("default-speed");
  if (speedSel) {
    speedSel.addEventListener("change", () => {
      localStorage.setItem("course-player-default-speed", speedSel.value);
      showSettingsToast(`Velocidade padrão: ${speedSel.value}x`);
    });
  }

  const bindLocalSwitch = (id, key, invert, onMsg, offMsg) => {
    const sw = document.getElementById(id);
    if (!sw) return;
    sw.addEventListener("click", () => {
      const current = invert ? localStorage.getItem(key) !== "0" : localStorage.getItem(key) === "1";
      const next = !current;
      localStorage.setItem(key, next ? "1" : "0");
      sw.classList.toggle("on", next);
      sw.setAttribute("aria-checked", String(next));
      showSettingsToast(next ? onMsg : offMsg);
    });
  };

  bindLocalSwitch("toggle-dereverb", "course-player-dereverb", false, "Filtro de voz ativado", "Filtro de voz desativado");
  bindLocalSwitch("toggle-autoplay", "course-player-autoplay", true, "Avanço automático ativado", "Avanço automático desativado");
  bindLocalSwitch("toggle-dynamic-header", "course-player-dynamic-header", false, "Cabeçalho dinâmico ativado", "Cabeçalho fixo ativado");
}

// ---------- Atalhos ----------

function renderSettingsAtalhos() {
  const shortcuts = getShortcuts();
  return `
    <div class="settings-section">
      <div class="settings-card-head">
        <div>
          <h2 class="settings-section-heading">Atalhos de Teclado</h2>
          <p class="settings-section-desc">Selecione qualquer ação abaixo e pressione a nova tecla desejada. Pressione Esc para cancelar a captura.</p>
        </div>
        <span class="lp-badge lp-badge--ok">Aplicação imediata</span>
      </div>

      <div class="shortcut-list">
        ${SHORTCUT_ORDER.map((action) => `
          <button class="shortcut-row" type="button" data-action="${action}">
            <span class="shortcut-name">${SHORTCUT_LABELS[action]}</span>
            <span class="shortcut-value">
              <kbd class="shortcut-key">${escapeHtml(shortcutLabel(shortcuts[action]))}</kbd>
            </span>
          </button>`).join("")}
      </div>

      <div class="settings-actions">
        <button class="btn btn--secondary" id="reset-shortcuts" type="button">Restaurar padrões</button>
      </div>
      <p class="shortcut-msg" role="status" aria-live="polite"></p>
    </div>`;
}

function bindSettingsAtalhos() {
  document.querySelectorAll(".shortcut-row").forEach((row) => {
    row.addEventListener("click", () => startCapture(row.dataset.action));
  });
  const reset = document.getElementById("reset-shortcuts");
  if (reset) {
    reset.addEventListener("click", () => {
      openConfirmDialog({
        title: "Restaurar atalhos padrão?",
        message: "Todos os atalhos personalizados voltarão aos valores originais do aplicativo.",
        confirmLabel: "Restaurar",
        cancelLabel: "Cancelar",
        onConfirm: () => {
          stopCapture();
          saveShortcuts(DEFAULT_SHORTCUTS);
          renderSettingsShortcutsRefresh();
          const msg = document.querySelector(".shortcut-msg");
          if (msg) {
            msg.className = "shortcut-msg";
            msg.textContent = "Atalhos restaurados para o padrão.";
          }
          showSettingsToast("Atalhos padrão restaurados");
        },
      });
    });
  }
}

// ---------- Bibliotecas ----------

function renderSettingsBibliotecas() {
  return `
    <div class="settings-section">
      <div class="settings-card-head">
        <div>
          <h2 class="settings-section-heading">Bibliotecas de Cursos</h2>
          <p class="settings-section-desc">Gerencie os diretórios onde ficam seus cursos (eMMC local ou pendrive USB). Bibliotecas removidas da lista não apagam arquivos em disco.</p>
        </div>
        <button class="btn btn--primary" id="lib-add" type="button">${lpIcon("plus", 15)} Nova biblioteca</button>
      </div>
      <div id="lib-status-banner"></div>
      <div class="lib-list" id="lib-list">
        <p class="settings-row-desc">Verificando bibliotecas e disponibilidade em disco…</p>
      </div>
      <div class="ai-inline-msg error" id="lib-error" role="alert" hidden></div>
    </div>`;
}

function bindSettingsBibliotecas() {
  const listEl = document.getElementById("lib-list");
  const addBtn = document.getElementById("lib-add");
  const errEl = document.getElementById("lib-error");
  const bannerEl = document.getElementById("lib-status-banner");

  function setError(msg) {
    if (!errEl) return;
    if (!msg) {
      errEl.hidden = true;
      errEl.textContent = "";
      return;
    }
    errEl.hidden = false;
    errEl.textContent = msg;
    if (typeof errEl.scrollIntoView === "function") {
      try { errEl.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch {}
    }
  }

  async function fetchLibsAndRender() {
    setError("");
    try {
      const [libRes, sysRes] = await Promise.all([
        fetch("/api/libraries"),
        fetch("/api/system/status").catch(() => null),
      ]);
      const data = await libRes.json();
      if (!libRes.ok || !Array.isArray(data.libraries)) throw new Error(data.error || "Erro ao listar bibliotecas");
      const sysData = sysRes && sysRes.ok ? await sysRes.json().catch(() => null) : null;
      const sysById = new Map((sysData?.libraries || []).map((s) => [s.id, s]));
      renderList(data.libraries || [], sysById);
    } catch (err) {
      setError(err.message);
      if (listEl) listEl.innerHTML = "";
    }
  }

  function renderList(libs, sysById) {
    if (!listEl) return;
    if (!libs.length) {
      listEl.innerHTML = '<div class="ai-empty">Nenhuma biblioteca configurada. Clique em <strong>Nova biblioteca</strong> para indicar a pasta dos seus cursos.</div>';
      if (bannerEl) bannerEl.innerHTML = "";
      return;
    }

    const enabledLibs = libs.filter((l) => l.enabled !== false);
    const unavailableCount = enabledLibs.filter((l) => {
      const st = sysById.get(l.id);
      const isAvail = st ? st.available : (l.available !== undefined ? !!l.available : l.status === "ok");
      return !isAvail;
    }).length;
    const emptyCount = enabledLibs.filter((l) => {
      const st = sysById.get(l.id);
      return st && st.available && st.empty;
    }).length;

    if (bannerEl) {
      if (unavailableCount > 0) {
        bannerEl.innerHTML = `<div class="lp-banner lp-banner--warn" role="status"><span class="lp-banner-icon">${lpIcon("alert", 16)}</span><span><strong>${unavailableCount} biblioteca(s) ativa(s) indisponível(eis).</strong> Verifique se o pendrive USB está conectado ou se o ponto de montagem existe em disco.</span></div>`;
      } else if (emptyCount > 0) {
        bannerEl.innerHTML = `<div class="lp-banner" role="status"><span class="lp-banner-icon">${lpIcon("info", 16)}</span><span>Pasta acessível, porém sem cursos detectados em ${emptyCount} biblioteca(s).</span></div>`;
      } else {
        bannerEl.innerHTML = `<div class="lp-banner lp-banner--ok" role="status"><span class="lp-banner-icon">${lpIcon("check", 16)}</span><span>Todas as ${enabledLibs.length} biblioteca(s) ativa(s) estão acessíveis.</span></div>`;
      }
    }

    const activeCount = libs.filter((l) => l.enabled !== false).length;
    listEl.innerHTML = libs.map((lib) => {
      const isDefault = lib.id === "default";
      const enabled = lib.enabled !== false;
      const disableToggle = enabled && activeCount <= 1;
      const st = sysById.get(lib.id);
      const available = st ? st.available : (lib.available !== undefined ? !!lib.available : lib.status === "ok");
      const isEmpty = st ? (available && st.empty) : (available && Number(lib.courseCount || 0) === 0);
      const displayPath = lib.path || "Caminho oculto em acesso remoto";

      let badgeHtml;
      if (!enabled) {
        badgeHtml = '<span class="lib-badge lib-badge-off">Desativada</span>';
      } else if (!available) {
        badgeHtml = '<span class="lib-badge lib-badge-warn">Desconectada / Indisponível</span>';
      } else if (isEmpty) {
        badgeHtml = '<span class="lib-badge lib-badge-warn">Disponível (vazia)</span>';
      } else {
        badgeHtml = '<span class="lib-badge lib-badge-ok">Disponível</span>';
      }

      const count = available
        ? `${lib.courseCount || 0} ${(lib.courseCount || 0) === 1 ? "curso" : "cursos"}`
        : "Pasta inacessível";

      const actions = [];
      if (enabled) {
        actions.push(`<button class="lib-btn" type="button" data-action="rescan" data-lib-id="${escapeHtml(lib.id)}">Reescanear</button>`);
      }
      actions.push(`<button class="lib-btn" type="button" data-action="edit" data-lib-id="${escapeHtml(lib.id)}">Editar</button>`);
      actions.push(`<button class="lib-btn" type="button" data-action="toggle" data-lib-id="${escapeHtml(lib.id)}" ${disableToggle ? 'disabled title="Não é possível desativar a única biblioteca ativa"' : ""}>${enabled ? "Desativar" : "Ativar"}</button>`);
      if (!isDefault || libs.length > 1) {
        actions.push(`<button class="lib-btn lib-btn-danger" type="button" data-action="remove" data-lib-id="${escapeHtml(lib.id)}">Remover</button>`);
      }

      return `
        <div class="lib-row" data-lib-id="${escapeHtml(lib.id)}">
          <div class="lib-row-main">
            <div class="lib-row-name">
              <span>${escapeHtml(lib.name)}</span>
              ${isDefault ? '<span class="lib-tag">Padrão</span>' : ""}
            </div>
            <div class="lib-row-path" title="${escapeHtml(displayPath)}">${escapeHtml(displayPath)}</div>
          </div>
          ${badgeHtml}
          <span class="lib-row-count">${count}</span>
          <div class="lib-row-actions">${actions.join("")}</div>
        </div>`;
    }).join("");

    listEl.querySelectorAll("button[data-action]").forEach((btn) => {
      const id = btn.dataset.libId;
      const action = btn.dataset.action;
      const lib = libs.find((l) => l.id === id);
      if (!lib) return;

      btn.addEventListener("click", async () => {
        setError("");
        if (action === "rescan") {
          await withBusyButton(btn, "Escaneando…", async () => {
            try {
              const res = await fetch(`/api/libraries/${encodeURIComponent(id)}/rescan`, { method: "POST" });
              const d = await res.json();
              if (!res.ok || !d.ok) throw new Error(d.error || "Erro ao reescanear");
              showSettingsToast(`${lib.name}: ${d.courseCount} ${d.courseCount === 1 ? "curso encontrado" : "cursos encontrados"}`);
              await fetchLibsAndRender();
              await loadAll({ silent: true });
            } catch (err) {
              setError(err.message);
            }
          });
        } else if (action === "toggle") {
          const nextEnabled = lib.enabled === false;
          const activeCount = libs.filter((l) => l.enabled !== false).length;
          if (!nextEnabled && activeCount <= 1) {
            setError("Não é possível desativar a única biblioteca ativa");
            return;
          }
          await withBusyButton(btn, "Atualizando…", async () => {
            try {
              const res = await fetch(`/api/libraries/${encodeURIComponent(id)}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ enabled: nextEnabled }),
              });
              const d = await res.json();
              if (!res.ok || !d.ok) throw new Error(d.error || "Erro ao atualizar");
              showSettingsToast(nextEnabled ? "Biblioteca ativada" : "Biblioteca desativada");
              await fetchLibsAndRender();
              await loadAll({ silent: true });
            } catch (err) {
              setError(err.message);
            }
          });
        } else if (action === "edit") {
          openLibraryDialog(lib, async () => {
            await fetchLibsAndRender();
            await loadAll({ silent: true });
          }, setError);
        } else if (action === "remove") {
          openConfirmDialog({
            title: "Remover biblioteca?",
            message: `"${lib.name}" (${lib.path}) será removida da lista de bibliotecas. Nenhum arquivo em disco será apagado.`,
            confirmLabel: "Remover",
            cancelLabel: "Cancelar",
            danger: true,
            onConfirm: async () => {
              try {
                const res = await fetch(`/api/libraries/${encodeURIComponent(id)}`, { method: "DELETE" });
                const d = await res.json();
                if (!res.ok || !d.ok) throw new Error(d.error || "Erro ao remover");
                showSettingsToast("Biblioteca removida");
                await fetchLibsAndRender();
                await loadAll({ silent: true });
              } catch (err) {
                setError(err.message);
              }
            },
          });
        }
      });
    });
  }

  if (addBtn) {
    addBtn.addEventListener("click", () => {
      setError("");
      openLibraryDialog(null, async () => {
        await fetchLibsAndRender();
        await loadAll({ silent: true });
      }, setError);
    });
  }

  fetchLibsAndRender();
}

function openLibraryDialog(existingLib, onSuccess, onError) {
  const isEdit = Boolean(existingLib);
  const originalPath = existingLib ? existingLib.path : "";
  const prevFocus = document.activeElement;
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="lib-dlg-title" aria-describedby="lib-dlg-desc">
      <div class="modal-title" id="lib-dlg-title">${isEdit ? "Editar biblioteca" : "Nova biblioteca"}</div>
      <div class="modal-message" id="lib-dlg-desc">${isEdit ? "Altere o nome de exibição ou atualize o caminho da pasta." : "Informe o caminho absoluto da pasta onde os cursos estão armazenados."}</div>
      <div class="modal-body">
        <div class="lib-field">
          <label class="ai-label" for="lib-dlg-name">Nome de exibição <span class="ai-req">*</span></label>
          <input class="ai-input" id="lib-dlg-name" type="text" placeholder="Ex.: Pendrive USB / Cursos Dev" value="${escapeHtml(existingLib ? existingLib.name : "")}">
        </div>
        <div class="lib-field">
          <label class="ai-label" for="lib-dlg-path">Caminho da pasta <span class="ai-req">*</span></label>
          <input class="ai-input" id="lib-dlg-path" type="text" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="Ex.: /mnt/usb/cursos" value="${escapeHtml(originalPath)}">
        </div>
        <p class="ai-inline-msg error" id="lib-dlg-err" role="alert" hidden></p>
      </div>
      <div class="modal-actions">
        <button class="btn-cancel secondary-btn" type="button">Cancelar</button>
        <button class="btn-confirm" type="button">${isEdit ? "Salvar" : "Adicionar"}</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  const nameInput = overlay.querySelector("#lib-dlg-name");
  const pathInput = overlay.querySelector("#lib-dlg-path");
  const errBox = overlay.querySelector("#lib-dlg-err");
  const cancelBtn = overlay.querySelector(".btn-cancel");
  const confirmBtn = overlay.querySelector(".btn-confirm");

  function setDlgErr(fieldEl, msg) {
    [nameInput, pathInput].forEach((el) => el.removeAttribute("aria-invalid"));
    if (fieldEl) fieldEl.setAttribute("aria-invalid", "true");
    errBox.hidden = false;
    errBox.textContent = msg;
    if (fieldEl) fieldEl.focus();
  }

  function close() {
    document.removeEventListener("keydown", onKeydown, true);
    overlay.remove();
    if (prevFocus && typeof prevFocus.focus === "function") {
      try { prevFocus.focus(); } catch {}
    }
  }

  function onKeydown(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === "Tab") {
      const focusables = [...overlay.querySelectorAll('button:not([disabled]), input:not([disabled])')];
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }
  document.addEventListener("keydown", onKeydown, true);
  cancelBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });

  confirmBtn.addEventListener("click", async () => {
    const name = nameInput.value.trim();
    const path = pathInput.value.trim();
    if (!name) {
      setDlgErr(nameInput, "Informe um nome de exibição para a biblioteca.");
      return;
    }
    if (!path) {
      setDlgErr(pathInput, "Informe o caminho absoluto da pasta.");
      return;
    }
    errBox.hidden = true;
    await withBusyButton(confirmBtn, isEdit ? "Salvando…" : "Adicionando…", async () => {
      try {
        if (isEdit) {
          const body = { name };
          if (path !== originalPath) body.path = path;
          const res = await fetch(`/api/libraries/${encodeURIComponent(existingLib.id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          const d = await res.json();
          if (!res.ok || !d.ok) throw new Error(d.error || "Erro ao editar biblioteca");
          close();
          showSettingsToast("Biblioteca atualizada");
          await onSuccess();
        } else {
          const res = await fetch("/api/libraries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, path }),
          });
          const d = await res.json();
          if (!res.ok || !d.ok) throw new Error(d.error || "Erro ao adicionar biblioteca");
          close();
          showSettingsToast(`Biblioteca adicionada (${d.courseCount} cursos)`);
          await onSuccess();
        }
      } catch (err) {
        setDlgErr(pathInput, err.message);
        if (onError) onError(err.message);
      }
    });
  });

  (isEdit ? nameInput : pathInput).focus();
}

// ---------- Dados, Workspace & Zona Crítica ----------

function renderSettingsDados() {
  return `
    <div class="settings-section">
      <div class="settings-card-head">
        <div>
          <h2 class="settings-section-heading">Uso de Armazenamento</h2>
          <p class="settings-section-desc">Espaço ocupado por dados do aplicativo, cache de conversão e legendas locais.</p>
        </div>
      </div>
      <div class="storage-status" id="storage-status"><p class="ai-inline-msg">Calculando uso em disco…</p></div>
    </div>

    <div class="settings-section">
      <div class="settings-card-head">
        <div>
          <h2 class="settings-section-heading">Workspace de Legendas</h2>
          <p class="settings-section-desc">Define onde são gravados áudio temporário e transcrições brutas. Se o pendrive estiver somente leitura, use a pasta padrão na eMMC.</p>
        </div>
      </div>
      <div class="workspace-fields" id="workspace-fields"></div>
      <div class="settings-actions">
        <button class="btn btn--secondary" id="cleanup-workspace" type="button">Limpar temporários do workspace</button>
        <button class="btn btn--secondary" id="clear-transcode-cache" type="button">Limpar cache de vídeo/áudio</button>
      </div>
    </div>

    <div class="settings-section settings-danger-card">
      <div class="settings-card-head">
        <div>
          <h2 class="settings-section-heading settings-danger-heading">Zona Crítica · Progresso de Estudos</h2>
          <p class="settings-section-desc">Remove definitivamente o histórico de aulas concluídas, notas e marcadores de todas as bibliotecas. Esta operação não pode ser desfeita.</p>
        </div>
        <span class="lp-badge lp-badge--danger">Ação irreversível</span>
      </div>
      <div class="settings-actions">
        <button class="btn btn--danger" id="clear-all-progress" type="button">Apagar todo o progresso</button>
      </div>
    </div>`;
}

function bindSettingsDados() {
  const clearAll = document.getElementById("clear-all-progress");
  if (clearAll) {
    clearAll.addEventListener("click", () => {
      openConfirmDialog({
        title: "Apagar todo o progresso?",
        message: "Todo o progresso salvo será removido de forma permanente e todas as aulas voltarão a aparecer como não concluídas.",
        confirmLabel: "Apagar tudo",
        cancelLabel: "Cancelar",
        danger: true,
        onConfirm: async () => {
          try {
            await clearProgress();
            await loadAll({ silent: true });
            showSettingsToast("Progresso apagado com sucesso");
          } catch (err) {
            showSettingsToast(err.message || "Falha ao apagar progresso", true);
          }
        },
      });
    });
  }

  const clearCache = document.getElementById("clear-transcode-cache");
  if (clearCache) {
    clearCache.addEventListener("click", () => {
      openConfirmDialog({
        title: "Limpar cache de mídia?",
        message: "Remove os arquivos convertidos em cache de mídia. Seu progresso e suas legendas não serão afetados.",
        confirmLabel: "Limpar cache",
        cancelLabel: "Cancelar",
        onConfirm: async () => {
          try {
            await clearTranscodeCache();
            showSettingsToast("Cache de mídia removido");
            initSettingsStorage();
          } catch {
            showSettingsToast("Não foi possível limpar o cache", true);
          }
        },
      });
    });
  }

  initSettingsStorage();
}

function initSettingsStorage() {
  const box = document.getElementById("storage-status");
  const wsBox = document.getElementById("workspace-fields");
  const cleanupBtn = document.getElementById("cleanup-workspace");
  if (!box) return;

  fetch("/api/storage/status")
    .then((r) => r.json())
    .then((st) => {
      const ws = st.workspace || {};
      const freeText = st.appFreeBytes !== null && st.appFreeBytes !== undefined
        ? `${aiFormatSize(st.appFreeBytes)} livres`
        : "—";

      box.innerHTML = `
        <div class="storage-grid">
          <div class="storage-item">
            <span class="storage-value">${aiFormatSize(st.dataBytes)}</span>
            <span class="storage-label">Progresso e configs</span>
          </div>
          <div class="storage-item">
            <span class="storage-value">${aiFormatSize(st.transcodeBytes)}</span>
            <span class="storage-label">Cache transcode</span>
          </div>
          <div class="storage-item">
            <span class="storage-value">${aiFormatSize(st.subtitlesBytes)}</span>
            <span class="storage-label">Legendas e cache IA</span>
          </div>
          <div class="storage-item">
            <span class="storage-value">${freeText}</span>
            <span class="storage-label">Livre no volume</span>
          </div>
        </div>`;

      if (wsBox) {
        const resolved = ws.dirResolved || "";
        const wsFree = ws.freeBytes !== null && ws.freeBytes !== undefined ? ` (${aiFormatSize(ws.freeBytes)} livres)` : "";
        wsBox.innerHTML = `
          <label class="ws-mode">
            <input type="radio" name="ws-mode" value="default" ${ws.mode !== "custom" ? "checked" : ""}>
            <span>Automático (<code>data/subtitles/workspace/</code> no armazenamento do app)</span>
          </label>
          <label class="ws-mode">
            <input type="radio" name="ws-mode" value="custom" ${ws.mode === "custom" ? "checked" : ""}>
            <span>Pasta personalizada</span>
          </label>
          <div class="workspace-dir-row">
            <input class="ai-input" id="ws-dir" type="text" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="/caminho/para/workspace" value="${escapeHtml(ws.dir || "")}" ${ws.mode === "custom" ? "" : "disabled"}>
            <button class="btn btn--primary" id="ws-apply" type="button">Aplicar</button>
            <span class="settings-dirty-pill" hidden>${lpIcon("alert", 13)} Não aplicado</span>
          </div>
          <p class="ai-note" id="ws-note">${escapeHtml(resolved ? "Diretório ativo: " + resolved + wsFree : "Workspace indisponível")}</p>`;

        const dirEl = document.getElementById("ws-dir");
        const applyBtn = document.getElementById("ws-apply");
        wsBox.querySelectorAll('input[name="ws-mode"]').forEach((r) => {
          r.addEventListener("change", () => {
            if (dirEl) dirEl.disabled = r.value !== "custom";
            markSettingsDirty();
          });
        });
        if (dirEl) {
          dirEl.addEventListener("input", () => markSettingsDirty());
        }
        if (applyBtn) {
          applyBtn.addEventListener("click", () => withBusyButton(applyBtn, "Aplicando…", async () => {
            const mode = wsBox.querySelector('input[name="ws-mode"]:checked')?.value || "default";
            const dir = dirEl ? dirEl.value.trim() : "";
            if (mode === "custom" && !dir) {
              if (dirEl) { dirEl.setAttribute("aria-invalid", "true"); dirEl.focus(); }
              showSettingsToast("Informe o caminho da pasta personalizada", true);
              return;
            }
            if (dirEl) dirEl.removeAttribute("aria-invalid");
            try {
              const res = await fetch("/api/ai/config", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ workspace: { mode, dir } }),
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.error || "Falha ao atualizar workspace");
              clearSettingsDirty();
              showSettingsToast("Workspace atualizado");
              initSettingsStorage();
            } catch (err) {
              showSettingsToast(err.message, true);
            }
          }));
        }
      }
    })
    .catch(() => {
      box.innerHTML = '<p class="ai-inline-msg error">Erro ao consultar uso em disco.</p>';
    });

  if (cleanupBtn) {
    cleanupBtn.addEventListener("click", () => withBusyButton(cleanupBtn, "Limpando…", async () => {
      try {
        const res = await fetch("/api/subtitles/workspace/cleanup", { method: "POST" });
        const d = await res.json();
        showSettingsToast(`Temporários removidos: ${aiFormatSize(d.freedBytes || 0)}`);
        initSettingsStorage();
      } catch {
        showSettingsToast("Falha ao limpar temporários", true);
      }
    }));
  }
}

// ---------- Sistema e Diagnóstico ----------

function renderSettingsDiagnostico() {
  return `
    <div class="settings-section">
      <div class="settings-card-head">
        <div>
          <h2 class="settings-section-heading">Saúde do Sistema e Hardware</h2>
          <p class="settings-section-desc">Diagnóstico em tempo real das bibliotecas montadas, capacidade de memória da plataforma e ferramentas nativas disponíveis.</p>
        </div>
        <button class="btn btn--secondary btn--sm" id="diag-refresh" type="button">${lpIcon("refresh", 14)} Atualizar</button>
      </div>

      <div class="lp-diag-grid" id="diag-hw-grid"></div>

      <div class="settings-row">
        <div class="settings-row-text">
          <div class="settings-row-title">Bibliotecas de cursos e montagem em disco</div>
          <div class="settings-row-desc" id="diag-root">Verificando diretórios…</div>
        </div>
      </div>

      <div class="settings-row">
        <div class="settings-row-text">
          <div class="settings-row-title">Servidor local e binários nativos</div>
          <div class="settings-row-desc" id="diag-server">Verificando serviços…</div>
        </div>
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-card-head">
        <div>
          <h2 class="settings-section-heading">Pipeline de Legendas e Logs</h2>
          <p class="settings-section-desc">Fila atual de processamento em segundo plano e registros recentes do servidor.</p>
        </div>
      </div>
      <div class="log-summary" id="log-summary"><p class="ai-inline-msg">Carregando…</p></div>
      <div class="log-queue" id="log-queue"><p class="ai-inline-msg">Carregando…</p></div>
      <div class="settings-actions">
        <button class="btn btn--secondary" id="log-toggle" type="button" aria-expanded="false" aria-controls="log-panel">Ver logs em tempo real</button>
      </div>
      <div class="log-panel" id="log-panel" hidden>
        <div class="log-filters" id="log-filters">
          <button class="log-filter active" type="button" data-lvl="all">Todos</button>
          <button class="log-filter" type="button" data-lvl="info">Info</button>
          <button class="log-filter" type="button" data-lvl="warn">Avisos</button>
          <button class="log-filter" type="button" data-lvl="error">Erros</button>
        </div>
        <div class="log-view" id="log-view" role="log" aria-live="polite"><p class="ai-inline-msg">Carregando…</p></div>
      </div>
    </div>`;
}

function bindSettingsDiagnostico() {
  initSettingsDiagnostics();
}

function initSettingsDiagnostics() {
  const hwGrid = document.getElementById("diag-hw-grid");
  const rootEl = document.getElementById("diag-root");
  const serverEl = document.getElementById("diag-server");
  const sumEl = document.getElementById("log-summary");
  const queueEl = document.getElementById("log-queue");
  const toggleBtn = document.getElementById("log-toggle");
  const panelEl = document.getElementById("log-panel");
  const filtersEl = document.getElementById("log-filters");
  const viewEl = document.getElementById("log-view");
  const refreshBtn = document.getElementById("diag-refresh");

  let activeLevel = "all";
  let timer = null;

  function renderBinBadge(label, ok) {
    return `<span class="lp-badge ${ok ? "lp-badge--ok" : "lp-badge--neutral"}">${lpIcon(ok ? "check" : "alert", 12)} ${escapeHtml(label)}</span>`;
  }

  async function refreshStatusAndSummary() {
    const [sysRes, aiStRes, subRes] = await Promise.all([
      fetch("/api/system/status").then((r) => r.json()).catch(() => null),
      fetch("/api/ai/status").then((r) => r.json()).catch(() => null),
      fetch("/api/subtitles/list").then((r) => r.json()).catch(() => null),
    ]);

    const hw = aiStRes?.hardware || {};
    const bins = aiStRes?.binaries || {};
    const ocrInfo = aiStRes?.ocr || {};
    const langs = ocrInfo.tesseractLangs || {};

    if (hwGrid) {
      const ramLabel = hw.totalMemMB ? `${hw.totalMemMB} MiB${hw.lowMemory ? " (perfil enxuto)" : ""}` : "—";
      const cpuLabel = hw.cpus ? `${hw.cpus} núcleos · ${hw.arch || ""}` : (hw.arch || "—");
      hwGrid.innerHTML = `
        <div class="lp-diag-tile">
          <div class="lp-diag-tile-label">Memória RAM</div>
          <div class="lp-diag-tile-value">${escapeHtml(ramLabel)}</div>
        </div>
        <div class="lp-diag-tile">
          <div class="lp-diag-tile-label">Processador</div>
          <div class="lp-diag-tile-value">${escapeHtml(cpuLabel)}</div>
        </div>
        <div class="lp-diag-tile">
          <div class="lp-diag-tile-label">Servidor HTTP</div>
          <div class="lp-diag-tile-value">${sysRes?.server ? "Ativo e respondendo" : "Verificando…"}</div>
        </div>`;
    }

    if (rootEl) {
      const libs = sysRes?.libraries;
      if (Array.isArray(libs) && libs.length) {
        rootEl.innerHTML = libs.map((l) => {
          const stText = !l.available
            ? "Indisponível / Desconectada"
            : (l.empty ? "Disponível (vazia)" : "Disponível");
          const cls = !l.available || l.empty ? "lp-badge--warn" : "lp-badge--ok";
          return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:6px;">
            <span><strong>${escapeHtml(l.name)}</strong> · <code>${escapeHtml(l.path)}</code></span>
            <span class="lp-badge ${cls}">${stText}</span>
          </div>`;
        }).join("");
      } else if (sysRes) {
        rootEl.textContent = sysRes.library
          ? `Biblioteca principal acessível${sysRes.empty ? " (vazia no momento)" : ""}.`
          : (sysRes.reason || "Nenhuma biblioteca acessível no disco.");
      } else {
        rootEl.textContent = "Não foi possível consultar o estado das bibliotecas.";
      }
    }

    if (serverEl) {
      const langSummary = ["por", "eng", "spa"]
        .filter((k) => langs[k])
        .map((k) => k.toUpperCase())
        .join(", ");
      const pills = [
        renderBinBadge("ffmpeg", !!bins.ffmpeg),
        renderBinBadge("whisper", !!bins.whisper),
        renderBinBadge("tesseract", !!bins.tesseract),
        renderBinBadge("pdftoppm", !!bins.pdftoppm),
        renderBinBadge("pdfjs", ocrInfo.pdfjs !== false),
      ];
      serverEl.innerHTML = `
        <div class="lp-diag-pills">${pills.join("")}</div>
        ${langSummary ? `<div style="margin-top:8px;">Idiomas Tesseract prontos: <code>${escapeHtml(langSummary)}</code></div>` : ""}`;
    }

    if (subRes && sumEl && queueEl) {
      const jobs = subRes.jobs || [];
      const countOf = (v) => (Array.isArray(v) ? v.length : (typeof v === "number" ? v : 0));
      const active = jobs.filter((j) => j.state === "running" || j.state === "queued");
      const failed = jobs.filter((j) => j.state === "error");
      sumEl.innerHTML = `
        <div class="log-summary-grid">
          <div class="log-summary-item"><span class="log-summary-num">${countOf(subRes.processed)}</span><span class="log-summary-label">Prontas</span></div>
          <div class="log-summary-item"><span class="log-summary-num">${countOf(subRes.running)}</span><span class="log-summary-label">Gerando</span></div>
          <div class="log-summary-item"><span class="log-summary-num">${countOf(subRes.queued)}</span><span class="log-summary-label">Em fila</span></div>
          <div class="log-summary-item"><span class="log-summary-num">${countOf(subRes.failed)}</span><span class="log-summary-label">Com erro</span></div>
        </div>`;
      if (!active.length && !failed.length) {
        queueEl.innerHTML = '<p class="ai-inline-msg">Nenhuma legenda na fila agora.</p>';
      } else {
        const items = [...active.slice(0, 6), ...failed.slice(0, 4)];
        const labels = {
          running: "Gerando",
          queued: "Na fila",
          error: "Erro",
        };
        queueEl.innerHTML = items.map((j) => {
          const name = (j.lessonRelPath || "").split(/[\\/]/).pop() || "aula";
          const st = labels[j.state] || j.state;
          const extra = j.stage ? ` (${j.stage})` : "";
          return `<div class="log-queue-item" title="${escapeHtml(j.error || "")}"><span class="log-queue-state">${st}${escapeHtml(extra)}</span>${escapeHtml(name)}</div>`;
        }).join("");
      }
    } else if (sumEl) {
      sumEl.innerHTML = '<p class="ai-inline-msg error">Erro ao consultar fila de legendas.</p>';
      if (queueEl) queueEl.innerHTML = "";
    }
  }

  function loadLogs() {
    if (!viewEl) return;
    const lvl = activeLevel === "all" ? "" : activeLevel;
    fetch(`/api/logs?limit=150${lvl ? "&level=" + lvl : ""}`)
      .then((r) => r.json())
      .then((data) => {
        const list = (data && data.logs) || [];
        if (!list.length) {
          viewEl.innerHTML = '<p class="ai-inline-msg">Nenhum log neste filtro.</p>';
          return;
        }
        viewEl.innerHTML = list.slice().reverse().map((l) => {
          const ts = l.ts ? l.ts.slice(11, 19) : "";
          const cls = l.level === "error" ? "log-level-error" : (l.level === "warn" ? "log-level-warn" : "log-level-info");
          return `<div class="log-line"><span class="log-time">${ts}</span><span class="log-level ${cls}">${(l.level || "info").toUpperCase()}</span><span class="log-msg">${escapeHtml(l.msg || "")}</span></div>`;
        }).join("");
      })
      .catch(() => {
        viewEl.innerHTML = '<p class="ai-inline-msg error">Erro ao carregar logs.</p>';
      });
  }

  refreshStatusAndSummary();

  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => withBusyButton(refreshBtn, "Atualizando…", async () => {
      await refreshStatusAndSummary();
      if (panelEl && !panelEl.hidden) loadLogs();
    }));
  }

  if (toggleBtn && panelEl) {
    toggleBtn.addEventListener("click", () => {
      const opening = panelEl.hidden;
      panelEl.hidden = !opening;
      toggleBtn.setAttribute("aria-expanded", String(opening));
      toggleBtn.textContent = opening ? "Ocultar logs" : "Ver logs em tempo real";
      if (opening) {
        loadLogs();
        timer = setInterval(() => {
          if (!document.getElementById("log-panel")) { clearInterval(timer); return; }
          loadLogs();
        }, 3000);
      } else if (timer) {
        clearInterval(timer);
        timer = null;
      }
    });
  }

  if (filtersEl) {
    filtersEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".log-filter");
      if (!btn) return;
      activeLevel = btn.dataset.lvl;
      filtersEl.querySelectorAll(".log-filter").forEach((b) => b.classList.toggle("active", b === btn));
      loadLogs();
    });
  }
}

// ---------- Seção Inteligência Artificial ----------

const AI_TABS = [
  { id: "overview", label: "Visão Geral" },
  { id: "tutor", label: "Tutor IA & OCR" },
  { id: "transcription", label: "Transcrição" },
  { id: "translation", label: "Tradução" },
  { id: "providers", label: "Provedores LLM" },
  { id: "models", label: "Modelos" },
  { id: "skills", label: "Skills" },
  { id: "advanced", label: "Avançado" },
];

const aiState = {
  tab: "overview",
  subTarget: null,
  config: null,
  status: null,
  subtitles: null,
  cleanSnapshot: null,
  editingProviderId: null,
  form: null,
};

async function loadAiData() {
  const [cfgRes, stRes, subRes] = await Promise.all([
    fetch("/api/ai/config"),
    fetch("/api/ai/status"),
    fetch("/api/subtitles/list"),
  ]);
  aiState.config = await cfgRes.json();
  aiState.cleanSnapshot = JSON.stringify(aiState.config);
  aiState.status = await stRes.json();
  aiState.subtitles = await subRes.json();
  subtitleGenerateEnabled = !!aiState.config?.transcription?.enabled;
}

function restoreAiFromSnapshot() {
  if (aiState.cleanSnapshot) {
    try { aiState.config = JSON.parse(aiState.cleanSnapshot); } catch {}
  }
}

function renderSettingsIA() {
  return `
    <div class="settings-section">
      <div class="settings-card-head">
        <div>
          <h2 class="settings-section-heading">Inteligência Artificial, Tutor e OCR</h2>
          <p class="settings-section-desc">Configure provedores de linguagem (locais ou nuvem), leitura OCR de apostilas, transcrição e otimização de contexto.</p>
        </div>
      </div>
      <div class="ai-tabs" role="tablist" aria-label="Configurações de IA">
        ${AI_TABS.map((t) => {
          const isAct = t.id === aiState.tab;
          return `<button class="ai-tab ${isAct ? "active" : ""}" id="ai-tab-${t.id}" type="button" role="tab" aria-selected="${isAct}" aria-controls="ai-panel" tabindex="${isAct ? "0" : "-1"}" data-ai-tab="${t.id}">${t.label}</button>`;
        }).join("")}
      </div>
      <div class="ai-panel" id="ai-panel" role="tabpanel" aria-labelledby="ai-tab-${aiState.tab}">
        <p class="ai-inline-msg">Carregando capacidades e configurações de IA…</p>
      </div>
    </div>`;
}

function bindSettingsIA() {
  const panel = document.getElementById("ai-panel");
  const tablist = document.querySelector(".ai-tabs");

  async function activateAiTab(nextTab, moveFocus = false) {
    if (!nextTab || nextTab === aiState.tab) {
      if (aiState.subTarget) scrollToSubTarget();
      return;
    }
    if (!(await confirmLeaveDirty())) return;
    aiState.tab = nextTab;
    aiState.editingProviderId = null;
    aiState.form = null;
    document.querySelectorAll(".ai-tab").forEach((b) => {
      const act = b.dataset.aiTab === nextTab;
      b.classList.toggle("active", act);
      b.setAttribute("aria-selected", String(act));
      b.setAttribute("tabindex", act ? "0" : "-1");
      if (act && moveFocus) b.focus();
    });
    if (panel) panel.setAttribute("aria-labelledby", `ai-tab-${nextTab}`);
    renderAiPanelInto(panel);
  }

  function scrollToSubTarget() {
    if (!aiState.subTarget) return;
    const tid = aiState.subTarget;
    aiState.subTarget = null;
    requestAnimationFrame(() => {
      const target = document.getElementById(tid);
      if (target) {
        try { target.scrollIntoView({ behavior: "smooth", block: "start" }); } catch {}
      }
    });
  }

  loadAiData()
    .then(() => {
      renderAiPanelInto(panel);
      scrollToSubTarget();
    })
    .catch(() => {
      if (panel) panel.innerHTML = '<p class="ai-inline-msg error">Erro ao carregar configurações de IA.</p>';
    });

  if (tablist) {
    tablist.addEventListener("click", (e) => {
      const btn = e.target.closest(".ai-tab");
      if (btn) activateAiTab(btn.dataset.aiTab, false);
    });

    tablist.addEventListener("keydown", (e) => {
      const tabs = [...tablist.querySelectorAll(".ai-tab")];
      const idx = tabs.indexOf(document.activeElement);
      if (idx === -1) return;
      let nextIdx = idx;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
      else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = tabs.length - 1;
      else return;
      e.preventDefault();
      activateAiTab(tabs[nextIdx].dataset.aiTab, true);
    });
  }
}

async function aiGoToTab(tabId, subTargetId = null) {
  if (!(await confirmLeaveDirty())) return;
  aiState.tab = tabId;
  aiState.subTarget = subTargetId;
  aiState.editingProviderId = null;
  aiState.form = null;
  document.querySelectorAll(".ai-tab").forEach((b) => {
    const act = b.dataset.aiTab === tabId;
    b.classList.toggle("active", act);
    b.setAttribute("aria-selected", String(act));
    b.setAttribute("tabindex", act ? "0" : "-1");
  });
  const panel = document.getElementById("ai-panel");
  if (panel) {
    panel.setAttribute("aria-labelledby", `ai-tab-${tabId}`);
    renderAiPanelInto(panel);
  }
  if (subTargetId) {
    aiState.subTarget = null;
    requestAnimationFrame(() => {
      const el = document.getElementById(subTargetId);
      if (el) {
        try { el.scrollIntoView({ behavior: "smooth", block: "start" }); } catch {}
      }
    });
  }
}

function renderAiPanelInto(panel) {
  if (!panel || !aiState.config) return;
  clearSettingsDirty();
  const t = aiState.tab;
  if (t === "overview") { panel.innerHTML = renderAiOverview(); bindAiOverview(); }
  else if (t === "transcription") { panel.innerHTML = renderAiTranscription(); bindAiTranscription(panel); }
  else if (t === "tutor") { panel.innerHTML = renderAiTutor(); bindAiTutor(panel); }
  else if (t === "translation") { panel.innerHTML = renderAiTranslation(); bindAiTranslation(panel); }
  else if (t === "skills") { panel.innerHTML = renderAiSkills(); bindAiSkills(panel); }
  else if (t === "providers") { panel.innerHTML = renderAiProviders(); bindAiProviders(panel); }
  else if (t === "models") { panel.innerHTML = renderAiModels(); bindAiModels(panel); }
  else if (t === "advanced") { panel.innerHTML = renderAiAdvanced(); bindAiAdvanced(panel); }
}

async function saveAiPatch(patch) {
  const res = await fetch("/api/ai/config", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Falha ao salvar");
  }
  aiState.config = await res.json();
  aiState.cleanSnapshot = JSON.stringify(aiState.config);
  clearSettingsDirty();
  subtitleGenerateEnabled = !!aiState.config?.transcription?.enabled;
  aiState.status = await (await fetch("/api/ai/status")).json();
}

function aiMsg(id, kind, text) {
  const el = document.getElementById(id);
  if (!el) return;
  el.hidden = !text;
  el.className = `ai-inline-msg ${kind}`;
  el.textContent = text || "";
}

function aiTranscriptionProvider(id) {
  const list = aiState.status?.transcription?.providers || [];
  return list.find((p) => p.id === id) || list[0] || null;
}

function renderHardwareNoticeBanner() {
  const hw = aiState.status?.hardware;
  const bins = aiState.status?.binaries || {};
  if (!hw) return "";
  const missing = ["ffmpeg", "whisper", "tesseract", "pdftoppm"].filter((b) => bins[b] === false);
  if (!hw.lowMemory && !missing.length) return "";
  const parts = [];
  if (hw.lowMemory) {
    parts.push(`Hardware enxuto detectado (${hw.totalMemMB} MiB RAM · ${hw.arch || "ARM64"}): recomendamos modelos compactos (ex.: ggml-tiny/base) e provedores LLM remotos.`);
  }
  if (missing.length) {
    parts.push(`Binários ausentes no dispositivo: ${missing.join(", ")}.`);
  }
  return `<div class="lp-banner lp-banner--warn" role="status"><span class="lp-banner-icon">${lpIcon("alert", 16)}</span><span>${escapeHtml(parts.join(" "))}</span></div>`;
}

// ---------- IA: Visão Geral ----------

function renderAiOverview() {
  const cfg = aiState.config;
  const tr = aiState.status?.transcription?.configured;
  const trInstalled = !!(tr && tr.installed && tr.available);
  const trModel = (tr?.models || []).find((m) => m.id === tr?.model)?.name || cfg?.transcription?.model || "";
  const trDot = trInstalled ? "ok" : (tr && tr.available ? "warn" : "off");
  const trSub = trInstalled
    ? "Disponível" + (trModel ? ` · ${trModel}` : "")
    : (tr && tr.available ? "Modelo .bin não instalado" : "Binário indisponível");

  const trlCfg = cfg?.translation || {};
  const trlProv = (cfg?.llm?.providers || []).find((p) => p.id === trlCfg.providerId) || (cfg?.llm?.providers || [])[0] || null;
  const trlDot = trlCfg.enabled !== false && trlProv ? "ok" : "off";
  const trlSub = trlCfg.enabled === false
    ? "Desativada"
    : (trlProv ? `Ativa · ${trlCfg.model || trlProv.defaultModel || "modelo padrão"}` : "Sem provedor LLM");

  const ocrSt = aiState.status?.ocr || null;
  const ocrEnabled = cfg?.ocr?.enabled !== false && (cfg?.ocr?.engine || "auto") !== "off";
  const ocrEngineLabelMap = {
    auto: "Automático (Tesseract)",
    "tesseract-cli": "Tesseract CLI",
    "tesseract-js": "Tesseract.js WASM",
    vlm: "Visão (VLM)",
    docling: "IBM Docling",
    off: "Desativado",
  };
  const ocrEngineLabel = ocrEngineLabelMap[cfg?.ocr?.engine || "auto"] || "Automático";
  const ocrDot = !ocrEnabled ? "off" : (ocrSt && ocrSt.canRun ? "ok" : "warn");
  const ocrSub = !ocrEnabled
    ? "Desativado"
    : (ocrSt && ocrSt.canRun ? `Pronto · ${ocrEngineLabel}` : `Pendente · ${ocrEngineLabel}`);

  const provCount = (cfg?.llm?.providers || []).length;
  const tuEnabled = cfg?.tutor?.enabled !== false && provCount > 0;
  const tuDot = tuEnabled ? "ok" : "off";
  const tuSub = tuEnabled ? `${provCount} provedor(es) disponível(is)` : "Requer provedor LLM";

  const s = aiState.subtitles;
  const subCount = (v) => (Array.isArray(v) ? v.length : (typeof v === "number" ? v : "—"));
  const stat = (n, label, cls) => `<span class="ai-stat"><b class="${cls}">${subCount(n)}</b> ${label}</span>`;

  return `
    ${renderHardwareNoticeBanner()}
    <div class="ai-status-grid">
      <button type="button" class="ai-status-card ai-status-card--link" data-jump-tab="tutor">
        <div class="ai-status-head">
          <span class="ai-status-dot ${tuDot}"></span>
          <span class="ai-status-title">Tutor IA</span>
        </div>
        <p class="ai-status-sub">${escapeHtml(tuSub)}</p>
        <p class="ai-status-desc">Assistente contextual sobre a aula, legendas e apostilas.</p>
      </button>

      <button type="button" class="ai-status-card ai-status-card--link" data-jump-tab="tutor" data-jump-target="ai-ocr-section">
        <div class="ai-status-head">
          <span class="ai-status-dot ${ocrDot}"></span>
          <span class="ai-status-title">Leitura &amp; OCR de PDFs</span>
        </div>
        <p class="ai-status-sub">${escapeHtml(ocrSub)}</p>
        <p class="ai-status-desc">Extração paginada e OCR offline em PT, EN e ES para apostilas escaneadas.</p>
      </button>

      <button type="button" class="ai-status-card ai-status-card--link" data-jump-tab="transcription">
        <div class="ai-status-head">
          <span class="ai-status-dot ${trDot}"></span>
          <span class="ai-status-title">Transcrição local</span>
        </div>
        <p class="ai-status-sub">${escapeHtml(trSub)}</p>
        <p class="ai-status-desc">Converte áudio em legendas VTT 100% offline.</p>
      </button>

      <button type="button" class="ai-status-card ai-status-card--link" data-jump-tab="translation">
        <div class="ai-status-head">
          <span class="ai-status-dot ${trlDot}"></span>
          <span class="ai-status-title">Tradução de legendas</span>
        </div>
        <p class="ai-status-sub">${escapeHtml(trlSub)}</p>
        <p class="ai-status-desc">Tradução sob demanda preservando marcações de tempo 1:1.</p>
      </button>
    </div>

    <div class="ai-pipeline-stats">
      ${stat(s ? s.processed : null, "vídeos processados", "ok")}
      ${stat(s ? s.queued : null, "em fila", "warn")}
      ${stat(s ? s.failed : null, "com erro", "err")}
    </div>
    <p class="ai-note">Clique em qualquer cartão acima para configurar o recurso diretamente. Legendas e OCR local nunca enviam arquivos para fora da rede.</p>`;
}

function bindAiOverview() {
  document.querySelectorAll(".ai-status-card--link[data-jump-tab]").forEach((card) => {
    card.addEventListener("click", () => {
      aiGoToTab(card.dataset.jumpTab, card.dataset.jumpTarget || null);
    });
  });
}

// ---------- IA: Transcrição ----------

function renderAiTranscription() {
  const cfg = aiState.config;
  const provs = aiState.status?.transcription?.providers || [];
  const prov = aiTranscriptionProvider(cfg.transcription.provider);
  const avail = !!(prov && prov.available);
  const modelOptions = (prov ? prov.models : []).map((m) =>
    `<option value="${m.id}" ${m.id === cfg.transcription.model ? "selected" : ""}>${escapeHtml(m.name)}${m.installed ? " (instalado)" : " — não instalado"}</option>`).join("");
  const langOptions = (prov ? prov.languages : []).map((l) =>
    `<option value="${l.id}" ${l.id === cfg.transcription.language ? "selected" : ""}>${escapeHtml(l.name)}</option>`).join("");
  const sub = aiState.subtitles;
  const subCount = (v) => (Array.isArray(v) ? v.length : (typeof v === "number" ? v : "—"));
  const trStat = (n, label, cls) => `<span class="ai-stat"><b class="${cls}">${subCount(n)}</b> ${label}</span>`;

  return `
    ${renderHardwareNoticeBanner()}
    <div class="ai-field ai-tr-summary">
      <div class="ai-tr-summary-head">
        <span class="ai-label">Legendas no pipeline</span>
        <a class="ai-tr-summary-link" href="#/settings/diagnostico">Ver fila e logs →</a>
      </div>
      <div class="ai-pipeline-stats">
        ${trStat(sub ? sub.processed : null, "prontas", "ok")}
        ${trStat(sub ? sub.queued : null, "em fila", "warn")}
        ${trStat(sub ? sub.running : null, "gerando", "warn")}
        ${trStat(sub ? sub.failed : null, "com erro", "err")}
      </div>
    </div>

    <div class="ai-field">
      <label class="ai-label" for="ai-tr-provider">Motor de transcrição</label>
      <select class="ai-select" id="ai-tr-provider">
        ${provs.map((p) => `<option value="${p.id}" ${p.id === cfg.transcription.provider ? "selected" : ""}>${escapeHtml(p.name)}${p.available ? "" : " (binário não encontrado)"}</option>`).join("")}
      </select>
      ${avail ? "" : '<p class="ai-note">Binário ausente no dispositivo. Sem ffmpeg e whisper-cli instalados, novas transcrições não serão iniciadas.</p>'}
    </div>

    <div class="ai-field">
      <label class="ai-label" for="ai-tr-model">Modelo de reconhecimento</label>
      <div class="workspace-dir-row" style="margin-top:0;">
        <select class="ai-select" id="ai-tr-model" style="flex:1;min-width:200px;">${modelOptions || '<option value="">—</option>'}</select>
        <button type="button" class="btn btn--secondary" id="ai-btn-select-model">Selecionar .bin</button>
        <button type="button" class="btn btn--secondary" id="ai-btn-open-models-dir">Pasta de modelos</button>
      </div>
      <p class="ai-note" id="ai-model-dir-hint"></p>
    </div>

    <div class="ai-field">
      <label class="ai-label" for="ai-tr-language">Idioma falado nas aulas</label>
      <select class="ai-select" id="ai-tr-language">${langOptions || '<option value="">—</option>'}</select>
    </div>

    <div class="ai-field ai-field-switch">
      <button class="switch ${cfg.transcription.enabled ? "on" : ""}" id="ai-tr-enabled" type="button" role="switch" aria-checked="${cfg.transcription.enabled}">
        <span class="switch-track"></span>
        <span class="switch-thumb"></span>
      </button>
      <div class="ai-switch-text">
        <label class="ai-label" for="ai-tr-enabled">Transcrição por IA habilitada</label>
        <p class="ai-field-desc">Libera geração de legendas automáticas ao abrir aulas ou sob solicitação.</p>
      </div>
    </div>

    <div class="ai-field">
      <span class="ai-label">Quando gerar legendas</span>
      <div class="ai-radio-row">
        <label class="ai-radio">
          <input type="radio" name="ai-tr-mode" value="auto" ${cfg.transcription.generateMode === "auto" ? "checked" : ""}>
          <span>Gerar automaticamente</span>
        </label>
        <label class="ai-radio">
          <input type="radio" name="ai-tr-mode" value="manual" ${cfg.transcription.generateMode === "manual" ? "checked" : ""}>
          <span>Gerar somente quando solicitado</span>
        </label>
      </div>
    </div>

    <div class="ai-field ai-field-switch">
      <button class="switch ${cfg.transcription.pregenFirstLesson !== false ? "on" : ""}" id="ai-tr-pregen-first" type="button" role="switch" aria-checked="${cfg.transcription.pregenFirstLesson !== false}">
        <span class="switch-track"></span>
        <span class="switch-thumb"></span>
      </button>
      <div class="ai-switch-text">
        <label class="ai-label" for="ai-tr-pregen-first">Pré-gerar a primeira aula de cada curso</label>
        <p class="ai-field-desc">Após escanear a biblioteca, enfileira a primeira aula com prioridade baixa.</p>
      </div>
    </div>

    <div class="ai-field ai-field-switch">
      <button class="switch ${cfg.transcription.pregenNextLesson !== false ? "on" : ""}" id="ai-tr-pregen-next" type="button" role="switch" aria-checked="${cfg.transcription.pregenNextLesson !== false}">
        <span class="switch-track"></span>
        <span class="switch-thumb"></span>
      </button>
      <div class="ai-switch-text">
        <label class="ai-label" for="ai-tr-pregen-next">Preparar a próxima aula</label>
        <p class="ai-field-desc">Ao assistir uma aula, prepara antecipadamente a legenda da aula seguinte.</p>
      </div>
    </div>

    <div class="ai-field ai-field-switch">
      <button class="switch ${cfg.transcription.background === true ? "on" : ""}" id="ai-tr-background" type="button" role="switch" aria-checked="${cfg.transcription.background === true}">
        <span class="switch-track"></span>
        <span class="switch-thumb"></span>
      </button>
      <div class="ai-switch-text">
        <label class="ai-label" for="ai-tr-background">Gerar legendas em segundo plano</label>
        <p class="ai-field-desc">Com a fila ociosa, processa vídeos restantes aos poucos. Desligado por padrão para preservar CPU/RAM.</p>
      </div>
    </div>

    ${lpDirtySaveBar({
      saveId: "ai-tr-save",
      resetId: "ai-tr-check",
      resetLabel: "Verificar instalação",
    })}
    <p class="ai-note">As legendas rodam em fila controlada para não interromper o vídeo. Caso faltem binários ou modelos, o status da aula permanece claramente sinalizado.</p>
    <p class="ai-inline-msg ok" id="ai-tr-msg" role="status" aria-live="polite" hidden></p>`;
}

function bindAiTranscription(panel) {
  const cfg = aiState.config;
  const onEdit = () => markSettingsDirty(restoreAiFromSnapshot);

  const providerEl = document.getElementById("ai-tr-provider");
  if (providerEl) {
    providerEl.addEventListener("change", () => {
      const prov = aiTranscriptionProvider(providerEl.value);
      cfg.transcription.provider = providerEl.value;
      cfg.transcription.model = prov && prov.models.length ? prov.models[0].id : "";
      cfg.transcription.language = prov && prov.languages.length ? prov.languages[0].id : "";
      renderAiPanelInto(panel);
      onEdit();
    });
  }
  const modelEl = document.getElementById("ai-tr-model");
  if (modelEl) modelEl.addEventListener("change", () => { cfg.transcription.model = modelEl.value; onEdit(); });
  const langEl = document.getElementById("ai-tr-language");
  if (langEl) langEl.addEventListener("change", () => { cfg.transcription.language = langEl.value; onEdit(); });

  const bindTrSwitch = (id, key, defVal) => {
    const sw = document.getElementById(id);
    if (!sw) return;
    sw.addEventListener("click", () => {
      const cur = cfg.transcription[key] !== undefined ? cfg.transcription[key] : defVal;
      cfg.transcription[key] = !cur;
      sw.classList.toggle("on", cfg.transcription[key]);
      sw.setAttribute("aria-checked", String(cfg.transcription[key]));
      onEdit();
    });
  };
  bindTrSwitch("ai-tr-enabled", "enabled", false);
  bindTrSwitch("ai-tr-pregen-first", "pregenFirstLesson", true);
  bindTrSwitch("ai-tr-pregen-next", "pregenNextLesson", true);
  bindTrSwitch("ai-tr-background", "background", false);

  document.querySelectorAll('input[name="ai-tr-mode"]').forEach((r) => {
    r.addEventListener("change", () => {
      if (r.checked) { cfg.transcription.generateMode = r.value; onEdit(); }
    });
  });

  const selModelBtn = document.getElementById("ai-btn-select-model");
  if (selModelBtn) {
    selModelBtn.addEventListener("click", () => withBusyButton(selModelBtn, "Abrindo…", async () => {
      try {
        const res = await fetch("/api/ai/models/select-file", { method: "POST" });
        const data = await res.json();
        if (data.ok) {
          await loadAiData();
          renderAiPanelInto(panel);
          aiMsg("ai-tr-msg", "ok", `Modelo selecionado: ${data.fileName || ""}`);
        } else if (!data.canceled) {
          aiMsg("ai-tr-msg", "error", data.error || "Seleção de arquivo disponível apenas no modo desktop.");
        }
      } catch {
        aiMsg("ai-tr-msg", "error", "Erro ao selecionar arquivo de modelo.");
      }
    }));
  }

  const openDirBtn = document.getElementById("ai-btn-open-models-dir");
  if (openDirBtn) {
    openDirBtn.addEventListener("click", async () => {
      try {
        await fetch("/api/ai/models/open-folder", { method: "POST" });
      } catch {}
    });
  }

  fetch("/api/ai/models/info")
    .then((r) => r.json())
    .then((info) => {
      const hint = document.getElementById("ai-model-dir-hint");
      if (hint && info && info.ok) {
        hint.innerHTML = `Pasta monitorada: <code>${escapeHtml(info.modelDir)}</code>`;
      }
    })
    .catch(() => {});

  const checkBtn = document.getElementById("ai-tr-check");
  if (checkBtn) {
    checkBtn.addEventListener("click", () => withBusyButton(checkBtn, "Verificando…", async () => {
      try {
        aiState.status = await (await fetch("/api/ai/status")).json();
        renderAiPanelInto(panel);
        aiMsg("ai-tr-msg", "ok", "Status de binários e modelos atualizado.");
      } catch {
        aiMsg("ai-tr-msg", "error", "Falha ao verificar instalação.");
      }
    }));
  }

  const saveBtn = document.getElementById("ai-tr-save");
  if (saveBtn) {
    saveBtn.addEventListener("click", () => withBusyButton(saveBtn, "Salvando…", async () => {
      try {
        await saveAiPatch({ transcription: cfg.transcription });
        aiMsg("ai-tr-msg", "ok", "Configurações de transcrição salvas.");
        showSettingsToast("Transcrição salva");
      } catch (err) {
        aiMsg("ai-tr-msg", "error", err.message);
      }
    }));
  }
}

// ---------- IA: Tutor IA & Documentos / OCR ----------

function renderAiTutor() {
  const cfg = aiState.config;
  const tu = cfg.tutor || {};
  const oc = cfg.ocr = cfg.ocr || { enabled: true, engine: "auto", language: "por+eng", vlmProviderId: "", vlmModel: "", doclingUrl: "" };
  const providers = cfg.llm?.providers || [];
  const provOptions = providers.map((p) =>
    `<option value="${p.id}" ${p.id === tu.providerId ? "selected" : ""}>${escapeHtml(p.name)}${p.defaultModel ? ` (${escapeHtml(p.defaultModel)})` : ""}</option>`).join("");

  const tuSwitch = (id, label, on, desc) => `
    <div class="ai-field ai-field-switch">
      <button class="switch ${on ? "on" : ""}" id="${id}" type="button" role="switch" aria-checked="${on}">
        <span class="switch-track"></span>
        <span class="switch-thumb"></span>
      </button>
      <div class="ai-switch-text">
        <label class="ai-label" for="${id}">${label}</label>
        ${desc ? `<p class="ai-field-desc">${desc}</p>` : ""}
      </div>
    </div>`;

  const providerBlock = providers.length ? `
    <div class="ai-field">
      <label class="ai-label" for="ai-tu-provider">Provedor LLM do Tutor</label>
      <select class="ai-select" id="ai-tu-provider">
        <option value="" ${!tu.providerId ? "selected" : ""}>Automático (primeiro provedor configurado)</option>
        ${provOptions}
      </select>
    </div>
    <div class="ai-field">
      <label class="ai-label" for="ai-tu-model">Modelo específico (opcional)</label>
      <input class="ai-input" id="ai-tu-model" type="text" autocorrect="off" autocapitalize="none" spellcheck="false" value="${escapeHtml(tu.model || "")}" placeholder="ex.: llama3.2, qwen2.5-coder, gpt-4o-mini…">
      <p class="ai-field-desc">Deixe vazio para herdar o modelo padrão configurado no provedor.</p>
    </div>
    <div class="ai-field">
      <label class="ai-label" for="ai-tu-temp">Temperatura / Criatividade: <span id="ai-tu-temp-val">${Number(tu.temperature !== undefined ? tu.temperature : 0.3).toFixed(1)}</span></label>
      <input class="ai-range" id="ai-tu-temp" type="range" min="0" max="1" step="0.1" value="${tu.temperature !== undefined ? tu.temperature : 0.3}">
      <p class="ai-field-desc">Valores próximos de 0.2 mantêm respostas diretas e fiéis à aula; valores maiores aumentam criatividade.</p>
    </div>`
    : `<div class="ai-empty">Nenhum provedor LLM cadastrado ainda. Adicione um provedor local (Ollama) ou remoto na aba Provedores.</div>
       <div class="settings-actions"><button class="btn btn--secondary" id="ai-tu-goto-providers" type="button">Ir para Provedores LLM</button></div>`;

  const ocrSt = aiState.status?.ocr || {};
  const tLangs = ocrSt.tesseractLangs || {};
  const ocrEngine = oc.engine || "auto";
  const ocrEnabled = oc.enabled !== false && ocrEngine !== "off";
  const vlmProvOptions = providers.map((p) =>
    `<option value="${p.id}" ${p.id === oc.vlmProviderId ? "selected" : ""}>${escapeHtml(p.name)}${p.defaultModel ? ` (${escapeHtml(p.defaultModel)})` : ""}</option>`).join("");

  let ocrSummaryHtml = "";
  const pdfjsReady = ocrSt.pdfjs !== false;
  if (!ocrSt.checkedAt) {
    ocrSummaryHtml = "Carregando disponibilidade de leitura e OCR de PDFs…";
  } else {
    const langTags = [
      { code: "por", label: "PT", ok: !!tLangs.por },
      { code: "eng", label: "EN", ok: !!tLangs.eng },
      { code: "spa", label: "ES", ok: !!tLangs.spa },
    ].map((l) => `<span class="lp-badge ${l.ok ? "lp-badge--ok" : "lp-badge--neutral"}">${l.label} ${l.ok ? "OK" : "Ausente"}</span>`).join("");

    ocrSummaryHtml = `
      <div class="ai-ocr-status-title">${ocrSt.canRun ? "Motor OCR operacional" : "OCR offline pendente de binário"}</div>
      <div class="lp-diag-pills" style="margin:6px 0;">
        <span class="lp-badge ${pdfjsReady ? "lp-badge--ok" : "lp-badge--danger"}">PDF.js ${pdfjsReady ? "Ativo" : "Erro"}</span>
        <span class="lp-badge ${ocrSt.pdftoppm ? "lp-badge--ok" : "lp-badge--warn"}">pdftoppm ${ocrSt.pdftoppm ? "OK" : "Ausente"}</span>
        <span class="lp-badge ${ocrSt.tesseract ? "lp-badge--ok" : "lp-badge--warn"}">Tesseract ${ocrSt.tesseract ? "OK" : "Ausente"}</span>
        ${langTags}
      </div>
      <div class="ai-note" style="margin-top:4px;">${ocrSt.recommendation ? escapeHtml(ocrSt.recommendation) : (ocrSt.canRun ? "Pronto para ler apostilas e slides escaneados sem internet." : "PDFs com texto continuam sendo lidos pelo PDF.js; para PDFs em imagem instale tesseract-ocr e poppler-utils.")}</div>`;
  }

  return `
    <h4 class="ai-block-title">Comportamento do Tutor IA</h4>
    ${tuSwitch("ai-tu-enabled", "Ativar Tutor IA no player", tu.enabled !== false, "Exibe o assistente ao lado do vídeo com contexto automático da aula e materiais.")}
    <hr class="ai-sep">
    <h4 class="ai-block-title">Modelo de Linguagem</h4>
    ${providerBlock}
    <hr class="ai-sep">
    <h4 class="ai-block-title">Contexto da Aula</h4>
    ${tuSwitch("ai-tu-inc-trans", "Incluir transcrição/legenda no contexto", tu.includeTranscript !== false, "Envia o conteúdo da aula e trecho ao redor do minuto atual para respostas precisas.")}
    ${tuSwitch("ai-tu-inc-mat", "Incluir apostilas e materiais no contexto", tu.includeMaterials !== false, "Anexa código, textos e PDFs da pasta do módulo automaticamente.")}
    <div class="ai-field">
      <label class="ai-label" for="ai-tu-tool-mode">Leitura interativa de apostilas extensas (Tool Calling)</label>
      <select class="ai-select" id="ai-tu-tool-mode" aria-describedby="ai-tu-tool-mode-desc">
        <option value="auto" ${(!tu.toolMode || tu.toolMode === "auto") ? "selected" : ""}>Automático (Recomendado)</option>
        <option value="native" ${tu.toolMode === "native" ? "selected" : ""}>Nativo apenas (OpenAI / Ollama com tools)</option>
        <option value="prompt" ${tu.toolMode === "prompt" ? "selected" : ""}>Universal via prompt</option>
        <option value="off" ${tu.toolMode === "off" ? "selected" : ""}>Desativado</option>
      </select>
      <p class="ai-field-desc" id="ai-tu-tool-mode-desc">Permite ao Tutor pesquisar e ler páginas específicas de PDFs extensos sob demanda. Em <strong>Automático</strong>, tenta tool calling nativo e cai automaticamente para protocolo universal se o modelo não suportar <code>tools</code>.</p>
    </div>

    <hr class="ai-sep">
    <div id="ai-ocr-section">
      <h4 class="ai-block-title">Documentos &amp; OCR de PDFs Escaneados</h4>
      <div class="ai-field ai-ocr-status-box" id="ai-ocr-status-summary">${ocrSummaryHtml}</div>

      ${tuSwitch("ai-ocr-enabled", "Habilitar OCR automático em apostilas escaneadas", ocrEnabled, "Converte páginas de PDF sem texto selecionável em imagem e extrai o conteúdo para o Tutor e busca.")}

      <div class="ai-field">
        <label class="ai-label" for="ai-ocr-engine">Motor de OCR</label>
        <select class="ai-select" id="ai-ocr-engine" aria-describedby="ai-ocr-engine-desc">
          <option value="auto" ${ocrEngine === "auto" ? "selected" : ""}>Automático (Tesseract local — recomendado)</option>
          <option value="tesseract-cli" ${ocrEngine === "tesseract-cli" ? "selected" : ""}>Tesseract CLI (binário do sistema)</option>
          <option value="tesseract-js" ${ocrEngine === "tesseract-js" ? "selected" : ""}>Tesseract.js (WASM em memória)</option>
          <option value="vlm" ${ocrEngine === "vlm" ? "selected" : ""}>Modelo de Visão (VLM via API)</option>
          <option value="docling" ${ocrEngine === "docling" ? "selected" : ""}>IBM Docling (servidor local externo)</option>
          <option value="off" ${ocrEngine === "off" ? "selected" : ""}>Desativado</option>
        </select>
        <p class="ai-field-desc" id="ai-ocr-engine-desc">O modo <strong>Automático</strong> opera offline com Tesseract. Para tabelas densas ou fórmulas matemáticas, utilize <strong>VLM</strong> ou <strong>IBM Docling</strong>.</p>
      </div>

      <div id="ai-ocr-lang-fields" ${(ocrEngine === "auto" || ocrEngine === "tesseract-cli" || ocrEngine === "tesseract-js") ? "" : "hidden"}>
        <div class="ai-field">
          <label class="ai-label" for="ai-ocr-lang">Idiomas do reconhecimento OCR</label>
          <input class="ai-input" id="ai-ocr-lang" type="text" autocorrect="off" autocapitalize="none" spellcheck="false" value="${escapeHtml(oc.language || "por+eng")}" placeholder="por+eng">
          <p class="ai-field-desc">Códigos Tesseract separados por <code>+</code> (ex.: <code>por+eng</code>, <code>por+eng+spa</code>).</p>
          <div class="settings-actions" style="margin-top:8px;">
            <button type="button" class="btn btn--secondary btn--sm ai-ocr-dl-btn" data-ocr-lang="por">Baixar Português (por)</button>
            <button type="button" class="btn btn--secondary btn--sm ai-ocr-dl-btn" data-ocr-lang="eng">Baixar Inglês (eng)</button>
            <button type="button" class="btn btn--secondary btn--sm ai-ocr-dl-btn" data-ocr-lang="spa">Baixar Espanhol (spa)</button>
          </div>
          <p class="ai-inline-msg" id="ai-ocr-dl-msg" role="status" aria-live="polite" hidden></p>
        </div>
      </div>

      <div id="ai-ocr-vlm-fields" ${ocrEngine === "vlm" ? "" : "hidden"}>
        <div class="ai-field">
          <label class="ai-label" for="ai-ocr-vlm-provider">Provedor com suporte a Visão (VLM)</label>
          <select class="ai-select" id="ai-ocr-vlm-provider">
            <option value="" ${!oc.vlmProviderId ? "selected" : ""}>Mesmo provedor do Tutor IA</option>
            ${vlmProvOptions}
          </select>
        </div>
        <div class="ai-field">
          <label class="ai-label" for="ai-ocr-vlm-model">Modelo de visão</label>
          <input class="ai-input" id="ai-ocr-vlm-model" type="text" autocorrect="off" autocapitalize="none" spellcheck="false" value="${escapeHtml(oc.vlmModel || "")}" placeholder="ex.: qwen2.5vl:7b, gpt-4o-mini, gemini-2.5-flash" aria-describedby="ai-ocr-vlm-model-desc">
          <p class="ai-field-desc" id="ai-ocr-vlm-model-desc">Deixe vazio para usar o modelo padrão do provedor escolhido (necessita suporte a <code>image_url</code>).</p>
        </div>
      </div>

      <div id="ai-ocr-docling-fields" ${ocrEngine === "docling" ? "" : "hidden"}>
        <div class="ai-field">
          <label class="ai-label" for="ai-ocr-docling-url">URL do servidor IBM Docling</label>
          <div class="workspace-dir-row" style="margin-top:0;">
            <input class="ai-input" id="ai-ocr-docling-url" type="url" autocorrect="off" autocapitalize="none" spellcheck="false" value="${escapeHtml(oc.doclingUrl || "")}" placeholder="http://127.0.0.1:5001" aria-describedby="ai-ocr-docling-desc">
            <button class="btn btn--secondary" id="ai-ocr-docling-test" type="button">Testar conexão</button>
          </div>
          <p class="ai-field-desc" id="ai-ocr-docling-desc">Endpoint HTTP local do <code>docling-serve</code>. Ex.: <code>http://127.0.0.1:5001</code>.</p>
          <p class="ai-inline-msg" id="ai-ocr-docling-msg" role="status" aria-live="polite" hidden></p>
        </div>
      </div>
    </div>

    <hr class="ai-sep">
    <h4 class="ai-block-title">Prompt de Sistema Personalizado</h4>
    <div class="ai-field">
      <label class="ai-label" for="ai-tu-prompt">Instruções adicionais ao Tutor</label>
      <textarea class="ai-input ai-textarea" id="ai-tu-prompt" rows="4" placeholder="Deixe vazio para utilizar as diretrizes pedagógicas padrão com proteção anti-injeção.">${escapeHtml(tu.systemPrompt || "")}</textarea>
      <p class="ai-field-desc">Personalize o tom didático (ex.: foco prático, explicações passo a passo).</p>
    </div>

    ${lpDirtySaveBar({
      saveId: "ai-tu-save",
      resetId: "ai-tu-reset-prompt",
      resetLabel: "Restaurar prompt padrão",
    })}
    <p class="ai-inline-msg ok" id="ai-tu-msg" role="status" aria-live="polite" hidden></p>`;
}

function bindAiTutor(panel) {
  const cfg = aiState.config;
  const tu = cfg.tutor = cfg.tutor || { enabled: true, providerId: "", model: "", temperature: 0.3, includeTranscript: true, includeMaterials: true, toolMode: "auto", systemPrompt: "" };
  const oc = cfg.ocr = cfg.ocr || { enabled: true, engine: "auto", language: "por+eng", vlmProviderId: "", vlmModel: "", doclingUrl: "" };
  const onEdit = () => markSettingsDirty(restoreAiFromSnapshot);

  const gotoBtn = document.getElementById("ai-tu-goto-providers");
  if (gotoBtn) gotoBtn.addEventListener("click", () => aiGoToTab("providers"));

  const bindSwitch = (id, obj, key, defVal) => {
    const sw = document.getElementById(id);
    if (!sw) return;
    sw.addEventListener("click", () => {
      const cur = obj[key] !== undefined ? obj[key] : defVal;
      obj[key] = !cur;
      sw.classList.toggle("on", obj[key]);
      sw.setAttribute("aria-checked", String(obj[key]));
      onEdit();
    });
  };

  bindSwitch("ai-tu-enabled", tu, "enabled", true);
  bindSwitch("ai-tu-inc-trans", tu, "includeTranscript", true);
  bindSwitch("ai-tu-inc-mat", tu, "includeMaterials", true);
  bindSwitch("ai-ocr-enabled", oc, "enabled", true);

  const provSel = document.getElementById("ai-tu-provider");
  if (provSel) provSel.addEventListener("change", () => { tu.providerId = provSel.value; onEdit(); });
  const modelIn = document.getElementById("ai-tu-model");
  if (modelIn) modelIn.addEventListener("input", () => { tu.model = modelIn.value; onEdit(); });
  const toolModeSel = document.getElementById("ai-tu-tool-mode");
  if (toolModeSel) toolModeSel.addEventListener("change", () => { tu.toolMode = toolModeSel.value; onEdit(); });
  const promptIn = document.getElementById("ai-tu-prompt");
  if (promptIn) promptIn.addEventListener("input", () => { tu.systemPrompt = promptIn.value; onEdit(); });

  const tempInput = document.getElementById("ai-tu-temp");
  const tempVal = document.getElementById("ai-tu-temp-val");
  if (tempInput && tempVal) {
    tempInput.addEventListener("input", () => {
      tu.temperature = Number(tempInput.value) || 0.3;
      tempVal.textContent = tu.temperature.toFixed(1);
      onEdit();
    });
  }

  const ocrEngineSel = document.getElementById("ai-ocr-engine");
  const ocrLangFields = document.getElementById("ai-ocr-lang-fields");
  const ocrVlmFields = document.getElementById("ai-ocr-vlm-fields");
  const ocrDoclingFields = document.getElementById("ai-ocr-docling-fields");
  if (ocrEngineSel) {
    ocrEngineSel.addEventListener("change", () => {
      const val = ocrEngineSel.value;
      oc.engine = val;
      if (ocrLangFields) ocrLangFields.hidden = !(val === "auto" || val === "tesseract-cli" || val === "tesseract-js");
      if (ocrVlmFields) ocrVlmFields.hidden = val !== "vlm";
      if (ocrDoclingFields) ocrDoclingFields.hidden = val !== "docling";
      onEdit();
    });
  }

  const ocrLangIn = document.getElementById("ai-ocr-lang");
  if (ocrLangIn) ocrLangIn.addEventListener("input", () => { oc.language = ocrLangIn.value; onEdit(); });
  const ocrVlmProvSel = document.getElementById("ai-ocr-vlm-provider");
  if (ocrVlmProvSel) ocrVlmProvSel.addEventListener("change", () => { oc.vlmProviderId = ocrVlmProvSel.value; onEdit(); });
  const ocrVlmModelIn = document.getElementById("ai-ocr-vlm-model");
  if (ocrVlmModelIn) ocrVlmModelIn.addEventListener("input", () => { oc.vlmModel = ocrVlmModelIn.value; onEdit(); });
  const ocrDoclingUrlIn = document.getElementById("ai-ocr-docling-url");
  if (ocrDoclingUrlIn) {
    ocrDoclingUrlIn.addEventListener("input", () => {
      ocrDoclingUrlIn.removeAttribute("aria-invalid");
      oc.doclingUrl = ocrDoclingUrlIn.value;
      onEdit();
    });
  }

  document.querySelectorAll(".ai-ocr-dl-btn").forEach((btn) => {
    btn.addEventListener("click", () => withBusyButton(btn, "Baixando…", async () => {
      const lang = btn.dataset.ocrLang;
      aiMsg("ai-ocr-dl-msg", "ok", `Baixando pacote OCR (${lang})…`);
      try {
        const res = await fetch("/api/ai/ocr/download-lang", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || "Falha no download");
        aiState.status = await (await fetch("/api/ai/status")).json();
        aiMsg("ai-ocr-dl-msg", "ok", `Idioma ${lang} pronto (${data.cached ? "já em cache" : "baixado"}).`);
        showSettingsToast(`Pacote OCR ${lang} pronto`);
      } catch (err) {
        aiMsg("ai-ocr-dl-msg", "error", err.message);
      }
    }));
  });

  const testDoclingBtn = document.getElementById("ai-ocr-docling-test");
  if (testDoclingBtn) {
    testDoclingBtn.addEventListener("click", () => withBusyButton(testDoclingBtn, "Testando…", async () => {
      const urlVal = (ocrDoclingUrlIn ? ocrDoclingUrlIn.value : oc.doclingUrl || "").trim();
      if (!urlVal || !/^https?:\/\//i.test(urlVal)) {
        if (ocrDoclingUrlIn) { ocrDoclingUrlIn.setAttribute("aria-invalid", "true"); ocrDoclingUrlIn.focus(); }
        aiMsg("ai-ocr-docling-msg", "error", "Informe uma URL HTTP/HTTPS válida (ex.: http://127.0.0.1:5001).");
        return;
      }
      aiMsg("ai-ocr-docling-msg", "ok", "Testando conexão com Docling…");
      try {
        const res = await fetch("/api/ai/ocr/test-docling", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: urlVal }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || "Falha ao conectar");
        aiMsg("ai-ocr-docling-msg", "ok", `Conectado (${data.latencyMs}ms)`);
      } catch (err) {
        aiMsg("ai-ocr-docling-msg", "error", err.message);
      }
    }));
  }

  const resetPromptBtn = document.getElementById("ai-tu-reset-prompt");
  if (resetPromptBtn) {
    resetPromptBtn.addEventListener("click", () => {
      tu.systemPrompt = "";
      if (promptIn) promptIn.value = "";
      onEdit();
      aiMsg("ai-tu-msg", "ok", "Prompt limpo — clique em Salvar para aplicar.");
    });
  }

  const saveBtn = document.getElementById("ai-tu-save");
  if (saveBtn) {
    saveBtn.addEventListener("click", () => withBusyButton(saveBtn, "Salvando…", async () => {
      if (provSel) tu.providerId = provSel.value;
      if (modelIn) tu.model = modelIn.value.trim();
      if (toolModeSel) tu.toolMode = toolModeSel.value;
      if (promptIn) tu.systemPrompt = promptIn.value.trim();
      if (ocrEngineSel) oc.engine = ocrEngineSel.value;
      if (ocrLangIn) oc.language = ocrLangIn.value.trim() || "por+eng";
      if (ocrVlmProvSel) oc.vlmProviderId = ocrVlmProvSel.value;
      if (ocrVlmModelIn) oc.vlmModel = ocrVlmModelIn.value.trim();
      if (ocrDoclingUrlIn) {
        const dUrl = ocrDoclingUrlIn.value.trim();
        if (oc.engine === "docling" && (!dUrl || !/^https?:\/\//i.test(dUrl))) {
          ocrDoclingUrlIn.setAttribute("aria-invalid", "true");
          ocrDoclingUrlIn.focus();
          aiMsg("ai-tu-msg", "error", "Informe uma URL HTTP/HTTPS válida para o servidor IBM Docling.");
          return;
        }
        oc.doclingUrl = dUrl;
      }
      try {
        await saveAiPatch({ tutor: tu, ocr: oc });
        aiMsg("ai-tu-msg", "ok", "Configurações do Tutor IA e OCR salvas com sucesso.");
        showSettingsToast("Tutor IA & OCR salvos");
      } catch (err) {
        aiMsg("ai-tu-msg", "error", err.message);
      }
    }));
  }
}

// ---------- IA: Tradução ----------

function renderAiTranslation() {
  const cfg = aiState.config;
  const trl = cfg.translation || { enabled: true, providerId: "", model: "", targetLanguage: "pt", batchSize: 100, temperature: 0.3, customPrompt: "" };
  const providers = cfg.llm?.providers || [];
  const selProvider = providers.find((p) => p.id === trl.providerId) || providers[0] || null;
  const isLocalProvider = selProvider && selProvider.baseUrl && (
    selProvider.baseUrl.includes("127.0.0.1") ||
    selProvider.baseUrl.includes("localhost") ||
    selProvider.baseUrl.includes(":11434") ||
    selProvider.baseUrl.includes(":1234") ||
    selProvider.baseUrl.includes(":8080")
  );

  const trlSwitch = (id, label, on, desc) => `
    <div class="ai-field ai-field-switch">
      <button class="switch ${on ? "on" : ""}" id="${id}" type="button" role="switch" aria-checked="${on}">
        <span class="switch-track"></span>
        <span class="switch-thumb"></span>
      </button>
      <div class="ai-switch-text">
        <label class="ai-label" for="${id}">${label}</label>
        ${desc ? `<p class="ai-field-desc">${desc}</p>` : ""}
      </div>
    </div>`;

  const TARGET_LANGS = [
    { id: "pt", name: "Português (Brasil)" },
    { id: "en", name: "Inglês" },
    { id: "es", name: "Espanhol" },
    { id: "fr", name: "Francês" },
    { id: "de", name: "Alemão" },
    { id: "it", name: "Italiano" },
    { id: "nl", name: "Holandês" },
    { id: "ja", name: "Japonês" },
    { id: "ko", name: "Coreano" },
    { id: "zh", name: "Chinês" },
    { id: "ru", name: "Russo" },
  ];

  const llmBlock = providers.length ? `
    <div class="ai-field">
      <label class="ai-label" for="ai-trl-provider">Provedor LLM para tradução</label>
      <select class="ai-select" id="ai-trl-provider">
        <option value="" ${!trl.providerId ? "selected" : ""}>Padrão (primeiro configurado ou Tutor)</option>
        ${providers.map((p) => `<option value="${p.id}" ${p.id === trl.providerId ? "selected" : ""}>${escapeHtml(p.name)}${p.defaultModel ? ` (${escapeHtml(p.defaultModel)})` : ""}</option>`).join("")}
      </select>
      ${isLocalProvider ? `
        <div class="lp-banner lp-banner--ok" style="margin-top:8px;margin-bottom:0;">
          <span class="lp-banner-icon">${lpIcon("bolt", 15)}</span>
          <span><strong>Modelo Local ativo (${escapeHtml(selProvider.name)}):</strong> tradução offline sem custos por token.</span>
        </div>` : ""}
    </div>
    <div class="ai-field">
      <label class="ai-label" for="ai-trl-model">Modelo LLM específico</label>
      <input class="ai-input" id="ai-trl-model" type="text" autocorrect="off" autocapitalize="none" spellcheck="false" value="${escapeHtml(trl.model || "")}" placeholder="${selProvider?.defaultModel ? `Padrão: ${escapeHtml(selProvider.defaultModel)}` : "ex.: llama3.2, gemma2, gpt-4o-mini…"}">
      <p class="ai-field-desc">Se deixado em branco, utiliza o modelo padrão configurado no provedor.</p>
    </div>
    <div class="ai-field">
      <label class="ai-label" for="ai-trl-target-lang">Idioma de destino padrão</label>
      <select class="ai-select" id="ai-trl-target-lang">
        ${TARGET_LANGS.map((l) => `<option value="${l.id}" ${l.id === (trl.targetLanguage || "pt") ? "selected" : ""}>${escapeHtml(l.name)}</option>`).join("")}
      </select>
    </div>
    <div class="ai-field">
      <label class="ai-label" for="ai-trl-batch-size">Tamanho do lote (falas por requisição)</label>
      <input class="ai-input ai-input-num" id="ai-trl-batch-size" type="number" min="20" max="200" step="10" value="${trl.batchSize || 100}">
      <p class="ai-field-desc">Entre 20 e 200 linhas por chamada ao modelo (recomendado: 100).</p>
    </div>
    <div class="ai-field">
      <label class="ai-label" for="ai-trl-temp">Temperatura / Precisão: <span id="ai-trl-temp-val">${Number(trl.temperature !== undefined ? trl.temperature : 0.3).toFixed(1)}</span></label>
      <input class="ai-range" id="ai-trl-temp" type="range" min="0" max="1" step="0.1" value="${trl.temperature !== undefined ? trl.temperature : 0.3}">
      <p class="ai-field-desc">Valores baixos (0.1–0.3) preservam termos técnicos e código com mais rigor.</p>
    </div>`
    : `<div class="ai-empty">Nenhum provedor LLM configurado.</div>
       <div class="settings-actions"><button class="btn btn--secondary" id="ai-trl-goto-providers" type="button">Ir para Provedores LLM</button></div>`;

  return `
    <h4 class="ai-block-title">Tradução de Legendas por IA</h4>
    <p class="ai-field-desc" style="margin-bottom:12px;">Traduz legendas sob demanda mantendo o alinhamento temporal 1:1 com a fala original.</p>
    ${trlSwitch("ai-trl-enabled", "Ativar tradução de legendas no player", trl.enabled !== false, "Exibe opções de tradução diretamente no menu de legendas (CC).")}
    <hr class="ai-sep">
    <h4 class="ai-block-title">Modelo e Idioma</h4>
    ${llmBlock}
    <hr class="ai-sep">
    <h4 class="ai-block-title">Glossário e Diretivas</h4>
    <div class="ai-field">
      <label class="ai-label" for="ai-trl-prompt">Termos a preservar / instruções extras</label>
      <textarea class="ai-input ai-textarea" id="ai-trl-prompt" rows="3" placeholder="Ex.: Não traduza 'query', 'schema', 'JOIN'. Mantenha termos de código em inglês.">${escapeHtml(trl.customPrompt || "")}</textarea>
    </div>
    ${lpDirtySaveBar({
      saveId: "ai-trl-save",
      resetId: "ai-trl-reset",
      resetLabel: "Restaurar padrões",
    })}
    <p class="ai-inline-msg ok" id="ai-trl-msg" role="status" aria-live="polite" hidden></p>`;
}

function bindAiTranslation(panel) {
  const cfg = aiState.config;
  const trl = cfg.translation = cfg.translation || { enabled: true, providerId: "", model: "", targetLanguage: "pt", batchSize: 100, temperature: 0.3, customPrompt: "" };
  const onEdit = () => markSettingsDirty(restoreAiFromSnapshot);

  const gotoBtn = document.getElementById("ai-trl-goto-providers");
  if (gotoBtn) gotoBtn.addEventListener("click", () => aiGoToTab("providers"));

  const swEnabled = document.getElementById("ai-trl-enabled");
  if (swEnabled) {
    swEnabled.addEventListener("click", () => {
      trl.enabled = !trl.enabled;
      swEnabled.classList.toggle("on", trl.enabled);
      swEnabled.setAttribute("aria-checked", String(trl.enabled));
      onEdit();
    });
  }

  const provSel = document.getElementById("ai-trl-provider");
  if (provSel) {
    provSel.addEventListener("change", () => {
      trl.providerId = provSel.value;
      renderAiPanelInto(panel);
      onEdit();
    });
  }

  ["ai-trl-model", "ai-trl-target-lang", "ai-trl-batch-size", "ai-trl-prompt"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener(el.tagName === "SELECT" ? "change" : "input", onEdit);
  });

  const tempInput = document.getElementById("ai-trl-temp");
  const tempVal = document.getElementById("ai-trl-temp-val");
  if (tempInput && tempVal) {
    tempInput.addEventListener("input", () => {
      trl.temperature = Number(tempInput.value) || 0.3;
      tempVal.textContent = trl.temperature.toFixed(1);
      onEdit();
    });
  }

  const resetBtn = document.getElementById("ai-trl-reset");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      trl.providerId = "";
      trl.model = "";
      trl.targetLanguage = "pt";
      trl.batchSize = 100;
      trl.temperature = 0.3;
      trl.customPrompt = "";
      renderAiPanelInto(panel);
      onEdit();
    });
  }

  const saveBtn = document.getElementById("ai-trl-save");
  if (saveBtn) {
    saveBtn.addEventListener("click", () => withBusyButton(saveBtn, "Salvando…", async () => {
      if (provSel) trl.providerId = provSel.value;
      const modelIn = document.getElementById("ai-trl-model");
      if (modelIn) trl.model = modelIn.value.trim();
      const langSel = document.getElementById("ai-trl-target-lang");
      if (langSel) trl.targetLanguage = langSel.value;
      const batchIn = document.getElementById("ai-trl-batch-size");
      if (batchIn) trl.batchSize = Math.min(200, Math.max(20, parseInt(batchIn.value, 10) || 100));
      const promptIn = document.getElementById("ai-trl-prompt");
      if (promptIn) trl.customPrompt = promptIn.value.trim();
      try {
        await saveAiPatch({ translation: trl });
        aiMsg("ai-trl-msg", "ok", "Configurações de Tradução salvas.");
        showSettingsToast("Tradução salva");
      } catch (err) {
        aiMsg("ai-trl-msg", "error", err.message);
      }
    }));
  }
}

// ---------- IA: Skills ----------

function renderAiSkills() {
  const cfg = aiState.config;
  const sk = cfg.skills = cfg.skills || {
    caveman: { enabled: false, mode: "caveman", preserveCode: true, customInstructions: "", applyToTutor: true },
    rtk: { enabled: false, stripBoilerplate: true, filterLogs: true, maxLinesPerSnippet: 60, applyToMaterials: true },
    headroom: { enabled: false, compressCode: true, compressJson: true, alignCache: true, applyToContext: true },
    adhd: { enabled: false, applyToTutor: true },
  };
  const cv = sk.caveman || {};
  const rtk = sk.rtk || {};
  const hr = sk.headroom || {};
  const adhd = sk.adhd || {};

  const skSwitch = (id, label, on, desc) => `
    <div class="ai-field ai-field-switch">
      <button class="switch ${on ? "on" : ""}" id="${id}" type="button" role="switch" aria-checked="${on}">
        <span class="switch-track"></span>
        <span class="switch-thumb"></span>
      </button>
      <div class="ai-switch-text">
        <label class="ai-label" for="${id}">${label}</label>
        ${desc ? `<p class="ai-field-desc">${desc}</p>` : ""}
      </div>
    </div>`;

  return `
    <p class="ai-field-desc" style="margin-bottom:16px;">Skills otimizam o consumo de tokens, limpeza de contexto e clareza das respostas do Tutor IA.</p>

    <div class="ai-field">
      <h4 class="ai-block-title">${lpIcon("bolt", 16)} Caveman <span class="ai-block-tag">Concise Mode</span></h4>
      <p class="ai-field-desc" style="margin-bottom:8px;">Comprime respostas mantendo termos técnicos e códigos exatos.</p>
      ${skSwitch("ai-sk-cv-enabled", "Habilitar Skill Caveman", cv.enabled === true)}
      <div class="ai-field" style="margin-top:8px;">
        <span class="ai-label">Modo de concisão</span>
        <div class="ai-radio-row">
          <label class="ai-radio"><input type="radio" name="ai-sk-cv-mode" value="caveman" ${cv.mode === "caveman" || !cv.mode ? "checked" : ""}><span>Caveman (Ultra-econômico)</span></label>
          <label class="ai-radio"><input type="radio" name="ai-sk-cv-mode" value="concise" ${cv.mode === "concise" ? "checked" : ""}><span>Conciso (Tópicos)</span></label>
          <label class="ai-radio"><input type="radio" name="ai-sk-cv-mode" value="custom" ${cv.mode === "custom" ? "checked" : ""}><span>Personalizado</span></label>
        </div>
      </div>
      <div class="ai-field" id="ai-sk-cv-custom-wrap" ${cv.mode === "custom" ? "" : "hidden"}>
        <label class="ai-label" for="ai-sk-cv-custom-input">Instruções personalizadas de concisão</label>
        <textarea class="ai-input ai-textarea" id="ai-sk-cv-custom-input" rows="2" placeholder="Ex.: Responda em bullet points curtos…">${escapeHtml(cv.customInstructions || "")}</textarea>
      </div>
      ${skSwitch("ai-sk-cv-code", "Preservar códigos e comandos exatos", cv.preserveCode !== false)}
      ${skSwitch("ai-sk-cv-tutor", "Aplicar nas conversas do Tutor IA", cv.applyToTutor !== false)}
    </div>

    <hr class="ai-sep">

    <div class="ai-field">
      <h4 class="ai-block-title">${lpIcon("sliders", 16)} RTK (Rust Token Killer) <span class="ai-block-tag">Noise Filter</span></h4>
      <p class="ai-field-desc" style="margin-bottom:8px;">Filtra separadores e logs repetitivos de materiais anexados.</p>
      ${skSwitch("ai-sk-rtk-enabled", "Habilitar Skill RTK", rtk.enabled === true)}
      ${skSwitch("ai-sk-rtk-boilerplate", "Remover divisores e boilerplates repetitivos", rtk.stripBoilerplate !== false)}
      ${skSwitch("ai-sk-rtk-logs", "Filtrar saídas de logs e stacktraces excessivos", rtk.filterLogs !== false)}
      <div class="ai-field">
        <label class="ai-label" for="ai-sk-rtk-maxlines">Limite máximo de linhas por trecho</label>
        <input class="ai-input ai-input-num" id="ai-sk-rtk-maxlines" type="number" min="10" max="500" value="${rtk.maxLinesPerSnippet || 60}">
      </div>
      ${skSwitch("ai-sk-rtk-materials", "Aplicar aos materiais de apoio (.txt, .md, .log, códigos)", rtk.applyToMaterials !== false)}
    </div>

    <hr class="ai-sep">

    <div class="ai-field">
      <h4 class="ai-block-title">${lpIcon("box", 16)} Headroom <span class="ai-block-tag">Context & Cache Layer</span></h4>
      ${skSwitch("ai-sk-hr-enabled", "Habilitar Skill Headroom", hr.enabled === true)}
      ${skSwitch("ai-sk-hr-code", "CodeCompressor: compactar quebras em código", hr.compressCode !== false)}
      ${skSwitch("ai-sk-hr-json", "SmartCrusher: compactar arquivos JSON", hr.compressJson !== false)}
      ${skSwitch("ai-sk-hr-align", "Prompt Cache Alignment: ordenação determinística", hr.alignCache !== false)}
      ${skSwitch("ai-sk-hr-context", "Aplicar na montagem do contexto da aula", hr.applyToContext !== false)}
    </div>

    <hr class="ai-sep">

    <div class="ai-field">
      <h4 class="ai-block-title">${lpIcon("target", 16)} ADHD <span class="ai-block-tag">Actionable Output</span></h4>
      <p class="ai-field-desc" style="margin-bottom:8px;">Direciona respostas do Tutor para passos acionáveis e diretos, sem preâmbulos.</p>
      ${skSwitch("ai-sk-adhd-enabled", "Habilitar Skill ADHD", adhd.enabled === true)}
      ${skSwitch("ai-sk-adhd-tutor", "Aplicar nas conversas do Tutor IA", adhd.applyToTutor !== false)}
    </div>

    ${lpDirtySaveBar({ saveId: "ai-sk-save", saveLabel: "Salvar Skills" })}
    <p class="ai-inline-msg ok" id="ai-sk-msg" role="status" aria-live="polite" hidden></p>`;
}

function bindAiSkills() {
  const cfg = aiState.config;
  const sk = cfg.skills = cfg.skills || {};
  const cv = sk.caveman = sk.caveman || {};
  const rtk = sk.rtk = sk.rtk || {};
  const hr = sk.headroom = sk.headroom || {};
  const adhd = sk.adhd = sk.adhd || {};
  const onEdit = () => markSettingsDirty(restoreAiFromSnapshot);

  const bindSwitch = (id, obj, key, defVal) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("click", () => {
      const cur = obj[key] !== undefined ? obj[key] : defVal;
      obj[key] = !cur;
      el.classList.toggle("on", obj[key]);
      el.setAttribute("aria-checked", String(obj[key]));
      onEdit();
    });
  };

  bindSwitch("ai-sk-cv-enabled", cv, "enabled", false);
  bindSwitch("ai-sk-cv-code", cv, "preserveCode", true);
  bindSwitch("ai-sk-cv-tutor", cv, "applyToTutor", true);

  const customWrap = document.getElementById("ai-sk-cv-custom-wrap");
  document.querySelectorAll('input[name="ai-sk-cv-mode"]').forEach((r) => {
    r.addEventListener("change", () => {
      if (r.checked) {
        cv.mode = r.value;
        if (customWrap) customWrap.hidden = cv.mode !== "custom";
        onEdit();
      }
    });
  });

  const customInput = document.getElementById("ai-sk-cv-custom-input");
  if (customInput) customInput.addEventListener("input", () => { cv.customInstructions = customInput.value; onEdit(); });

  bindSwitch("ai-sk-rtk-enabled", rtk, "enabled", false);
  bindSwitch("ai-sk-rtk-boilerplate", rtk, "stripBoilerplate", true);
  bindSwitch("ai-sk-rtk-logs", rtk, "filterLogs", true);
  bindSwitch("ai-sk-rtk-materials", rtk, "applyToMaterials", true);
  const maxLinesInput = document.getElementById("ai-sk-rtk-maxlines");
  if (maxLinesInput) maxLinesInput.addEventListener("input", () => { rtk.maxLinesPerSnippet = Number(maxLinesInput.value) || 60; onEdit(); });

  bindSwitch("ai-sk-hr-enabled", hr, "enabled", false);
  bindSwitch("ai-sk-hr-code", hr, "compressCode", true);
  bindSwitch("ai-sk-hr-json", hr, "compressJson", true);
  bindSwitch("ai-sk-hr-align", hr, "alignCache", true);
  bindSwitch("ai-sk-hr-context", hr, "applyToContext", true);

  bindSwitch("ai-sk-adhd-enabled", adhd, "enabled", false);
  bindSwitch("ai-sk-adhd-tutor", adhd, "applyToTutor", true);

  const saveBtn = document.getElementById("ai-sk-save");
  if (saveBtn) {
    saveBtn.addEventListener("click", () => withBusyButton(saveBtn, "Salvando…", async () => {
      try {
        if (customInput) cv.customInstructions = customInput.value;
        if (maxLinesInput) rtk.maxLinesPerSnippet = Math.min(500, Math.max(10, Number(maxLinesInput.value) || 60));
        await saveAiPatch({ skills: sk });
        aiMsg("ai-sk-msg", "ok", "Configurações de Skills salvas com sucesso.");
        showSettingsToast("Skills salvas");
      } catch (err) {
        aiMsg("ai-sk-msg", "error", err.message);
      }
    }));
  }
}

// ---------- IA: Provedores LLM ----------

function aiGenId() { return "p_" + Math.random().toString(36).slice(2, 12); }

async function aiTestProvider(payload, msgId) {
  const el = document.getElementById(msgId);
  if (el) { el.hidden = false; el.className = "ai-inline-msg"; el.textContent = "Testando conexão…"; }
  try {
    const res = await fetch("/api/ai/llm/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (el) {
      el.className = `ai-inline-msg ${data.ok ? "ok" : "error"}`;
      el.textContent = data.ok
        ? `Conectado · ${data.model || ""} · ${data.latencyMs}ms`
        : `Falha: ${data.error || "erro desconhecido"}`;
    }
  } catch {
    if (el) { el.className = "ai-inline-msg error"; el.textContent = "Falha ao testar conexão."; }
  }
}

const AI_PRESETS = [
  { id: "ollama", name: "Ollama (Local - http://127.0.0.1:11434/v1)", baseUrl: "http://127.0.0.1:11434/v1" },
  { id: "lmstudio", name: "LM Studio (Local - http://127.0.0.1:1234/v1)", baseUrl: "http://127.0.0.1:1234/v1" },
  { id: "llamacpp", name: "llama.cpp / vLLM (Local - http://127.0.0.1:8080/v1)", baseUrl: "http://127.0.0.1:8080/v1" },
  { id: "openrouter", name: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1" },
  { id: "openai", name: "OpenAI", baseUrl: "https://api.openai.com/v1" },
  { id: "omniroute", name: "OmniRoute", baseUrl: "" },
  { id: "custom", name: "Personalizado / outro compatível", baseUrl: "" },
];

function renderAiProviderCard(p) {
  const safeId = escapeHtml(p.id || "");
  const isLocal = p.baseUrl && (
    p.baseUrl.includes("127.0.0.1") ||
    p.baseUrl.includes("localhost") ||
    p.baseUrl.includes(":11434") ||
    p.baseUrl.includes(":1234") ||
    p.baseUrl.includes(":8080")
  );
  const keyBadge = p.hasApiKey
    ? '<span class="ai-provider-key has">Chave configurada</span>'
    : (isLocal ? '<span class="ai-provider-key has">Local · Sem chave</span>' : '<span class="ai-provider-key">Sem chave</span>');
  return `
    <div class="ai-provider-card">
      <div class="ai-provider-head">
        <div>
          <div class="ai-provider-name">${escapeHtml(p.name)}</div>
          <div class="ai-provider-meta">${escapeHtml(p.baseUrl || "—")}</div>
        </div>
        ${keyBadge}
      </div>
      <div class="ai-provider-model">Modelo padrão: <code>${escapeHtml(p.defaultModel || "não definido")}</code></div>
      <div class="ai-provider-actions">
        <button class="btn btn--secondary btn--sm" id="ai-test-${safeId}" type="button">Testar conexão</button>
        <button class="btn btn--secondary btn--sm" id="ai-edit-${safeId}" type="button">Editar</button>
        <button class="btn btn--danger btn--sm" id="ai-remove-${safeId}" type="button">Remover</button>
      </div>
      <p class="ai-inline-msg ok" id="ai-test-msg-${safeId}" role="status" aria-live="polite" hidden></p>
    </div>`;
}

function renderAiProviderForm() {
  const f = aiState.form;
  const editing = aiState.editingProviderId !== "_new";
  const existing = editing ? (aiState.config.llm?.providers || []).find((p) => p.id === aiState.editingProviderId) : null;
  const hasKey = !!(existing && existing.hasApiKey);
  return `
    <div class="ai-provider-form">
      <h4 class="ai-form-title">${editing ? "Editar provedor LLM" : "Novo provedor LLM"}</h4>
      <div class="ai-field">
        <label class="ai-label" for="ai-f-preset">Tipo / Preset</label>
        <select class="ai-select" id="ai-f-preset">
          ${AI_PRESETS.map((pr) => `<option value="${pr.id}" ${pr.id === f.preset ? "selected" : ""}>${escapeHtml(pr.name)}</option>`).join("")}
        </select>
      </div>
      <div class="ai-field">
        <label class="ai-label" for="ai-f-name">Nome de exibição <span class="ai-req">*</span></label>
        <input class="ai-input" id="ai-f-name" type="text" value="${escapeHtml(f.name)}" placeholder="ex.: Ollama Local, LM Studio, OpenRouter">
      </div>
      <div class="ai-field">
        <label class="ai-label" for="ai-f-url">Base URL compatível com OpenAI <span class="ai-req">*</span></label>
        <input class="ai-input" id="ai-f-url" type="url" autocorrect="off" autocapitalize="none" spellcheck="false" value="${escapeHtml(f.baseUrl)}" placeholder="http://127.0.0.1:11434/v1">
      </div>
      <div class="ai-field">
        <label class="ai-label" for="ai-f-model">Modelo padrão</label>
        <input class="ai-input" id="ai-f-model" type="text" autocorrect="off" autocapitalize="none" spellcheck="false" value="${escapeHtml(f.model)}" placeholder="ex.: llama3.2, qwen2.5-coder, gpt-4o-mini">
      </div>
      <div class="ai-field">
        <label class="ai-label" for="ai-f-key">API Key</label>
        <div class="ai-pw-wrap">
          <input class="ai-input" id="ai-f-key" type="password" value="${escapeHtml(f.apiKey)}" autocomplete="off" placeholder="${hasKey ? "•••••• (chave salva)" : "Opcional se servidor local"}">
          <button type="button" class="ai-eye" id="ai-f-eye" aria-label="Mostrar ou ocultar chave" aria-pressed="false">${lpIcon("eye", 16)}</button>
        </div>
        ${hasKey ? '<label class="ai-label-small"><input type="checkbox" id="ai-f-clearkey"> Limpar chave salva</label><p class="ai-note">Deixe vazio para manter a chave atual.</p>' : ""}
      </div>
      <div class="settings-actions">
        <button class="btn btn--secondary" id="ai-f-test" type="button">Testar conexão</button>
        <button class="btn btn--primary" id="ai-f-save" type="button">Salvar provedor</button>
        <button class="btn btn--secondary" id="ai-f-cancel" type="button">Cancelar</button>
      </div>
      <p class="ai-inline-msg ok" id="ai-f-msg" role="status" aria-live="polite" hidden></p>
    </div>`;
}

function renderAiProviders() {
  const list = aiState.config.llm?.providers || [];
  const formHtml = aiState.editingProviderId ? renderAiProviderForm() : "";
  const cardsHtml = list.length
    ? `<div class="ai-provider-list">${list.map(renderAiProviderCard).join("")}</div>`
    : (aiState.editingProviderId ? "" : '<p class="ai-empty">Nenhum provedor LLM configurado.</p>');
  return `
    <p class="ai-field-desc" style="margin-bottom:14px;">Qualquer servidor compatível com a API OpenAI funciona aqui (Ollama, LM Studio, llama.cpp, OpenRouter, OpenAI). Chaves são mantidas localmente.</p>
    ${formHtml}
    ${cardsHtml}
    <div class="settings-actions">
      <button class="btn btn--secondary" id="ai-pr-add" type="button">${lpIcon("plus", 15)} Adicionar provedor</button>
    </div>`;
}

function bindAiProviders(panel) {
  const list = aiState.config.llm?.providers || [];
  const add = document.getElementById("ai-pr-add");
  if (add) {
    add.addEventListener("click", () => {
      aiState.editingProviderId = "_new";
      aiState.form = { preset: "ollama", name: "Ollama Local", baseUrl: "http://127.0.0.1:11434/v1", model: "", apiKey: "", clearApiKey: false };
      renderAiPanelInto(panel);
      markSettingsDirty(restoreAiFromSnapshot);
    });
  }

  list.forEach((p) => {
    const testBtn = document.getElementById(`ai-test-${p.id}`);
    if (testBtn) testBtn.addEventListener("click", () => withBusyButton(testBtn, "Testando…", () => aiTestProvider({ providerId: p.id }, `ai-test-msg-${p.id}`)));

    const editBtn = document.getElementById(`ai-edit-${p.id}`);
    if (editBtn) {
      editBtn.addEventListener("click", () => {
        const match = AI_PRESETS.find((pr) => pr.baseUrl && pr.baseUrl === p.baseUrl);
        aiState.editingProviderId = p.id;
        aiState.form = {
          preset: match ? match.id : "custom",
          name: p.name || "",
          baseUrl: p.baseUrl || "",
          model: p.defaultModel || "",
          apiKey: "",
          clearApiKey: false,
        };
        renderAiPanelInto(panel);
        markSettingsDirty(restoreAiFromSnapshot);
      });
    }

    const remBtn = document.getElementById(`ai-remove-${p.id}`);
    if (remBtn) {
      remBtn.addEventListener("click", () => {
        openConfirmDialog({
          title: "Remover provedor LLM?",
          message: `O provedor "${p.name}" e sua chave configurada serão removidos.`,
          confirmLabel: "Remover",
          cancelLabel: "Cancelar",
          danger: true,
          onConfirm: async () => {
            await saveAiPatch({ llm: { removeProviderId: p.id } });
            renderAiPanelInto(panel);
            showSettingsToast("Provedor removido");
          },
        });
      });
    }
  });

  if (!document.getElementById("ai-f-name")) return;
  const f = aiState.form;
  const nameIn = document.getElementById("ai-f-name");
  const urlIn = document.getElementById("ai-f-url");
  const modelIn = document.getElementById("ai-f-model");
  const keyIn = document.getElementById("ai-f-key");

  const setField = () => {
    f.name = nameIn.value;
    f.baseUrl = urlIn.value;
    f.model = modelIn.value;
    f.apiKey = keyIn.value;
  };
  [nameIn, urlIn, modelIn, keyIn].forEach((el) => el.addEventListener("input", () => {
    el.removeAttribute("aria-invalid");
    markSettingsDirty(restoreAiFromSnapshot);
  }));

  document.getElementById("ai-f-preset").addEventListener("change", (e) => {
    const pr = AI_PRESETS.find((x) => x.id === e.target.value);
    f.preset = e.target.value;
    if (!pr) return;
    if (pr.baseUrl) urlIn.value = pr.baseUrl;
    if (!nameIn.value.trim() || AI_PRESETS.some((x) => x.name.startsWith(nameIn.value.trim()) || nameIn.value.trim() === "Ollama Local")) {
      nameIn.value = pr.id === "custom" ? "" : pr.name.split(" (")[0];
    }
    markSettingsDirty(restoreAiFromSnapshot);
  });

  const eyeBtn = document.getElementById("ai-f-eye");
  eyeBtn.addEventListener("click", () => {
    const showing = keyIn.type === "password";
    keyIn.type = showing ? "text" : "password";
    eyeBtn.setAttribute("aria-pressed", String(showing));
    eyeBtn.innerHTML = lpIcon(showing ? "eyeOff" : "eye", 16);
  });

  const clearKeyEl = document.getElementById("ai-f-clearkey");
  if (clearKeyEl) clearKeyEl.addEventListener("change", () => { f.clearApiKey = clearKeyEl.checked; });

  const save = document.getElementById("ai-f-save");
  save.addEventListener("click", () => withBusyButton(save, "Salvando…", async () => {
    setField();
    if (!f.name.trim()) {
      nameIn.setAttribute("aria-invalid", "true");
      nameIn.focus();
      aiMsg("ai-f-msg", "error", "Informe um nome de exibição.");
      return;
    }
    if (!f.baseUrl.trim() || !/^https?:\/\//i.test(f.baseUrl.trim())) {
      urlIn.setAttribute("aria-invalid", "true");
      urlIn.focus();
      aiMsg("ai-f-msg", "error", "Informe uma Base URL HTTP/HTTPS válida.");
      return;
    }
    const editing = aiState.editingProviderId !== "_new";
    const id = editing ? aiState.editingProviderId : aiGenId();
    const patch = {
      llm: {
        providers: [{
          id,
          type: "openai-compatible",
          name: f.name.trim(),
          baseUrl: f.baseUrl.trim(),
          defaultModel: f.model.trim(),
          apiKey: f.apiKey,
          clearApiKey: f.clearApiKey,
        }],
      },
    };
    try {
      await saveAiPatch(patch);
      aiState.editingProviderId = null;
      aiState.form = null;
      renderAiPanelInto(panel);
      showSettingsToast("Provedor LLM salvo");
    } catch (err) {
      aiMsg("ai-f-msg", "error", err.message);
    }
  }));

  document.getElementById("ai-f-cancel").addEventListener("click", () => {
    aiState.editingProviderId = null;
    aiState.form = null;
    renderAiPanelInto(panel);
  });

  const testBtn = document.getElementById("ai-f-test");
  testBtn.addEventListener("click", () => withBusyButton(testBtn, "Testando…", async () => {
    setField();
    await aiTestProvider({ baseUrl: f.baseUrl.trim(), model: f.model.trim(), apiKey: f.apiKey }, "ai-f-msg");
  }));
}

// ---------- IA: Modelos ----------

function aiFormatSize(bytes) {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let n = bytes;
  let u = 0;
  while (n >= 1024 && u < units.length - 1) { n /= 1024; u++; }
  return `${n.toFixed(u ? 1 : 0)} ${units[u]}`;
}

function renderAiModels() {
  const providers = aiState.status?.transcription?.providers || [];
  const llmProviders = aiState.config?.llm?.providers || [];
  const asrBlock = providers.length ? providers.map((pr) => `
    <div class="ai-provider-card">
      <div class="ai-provider-head">
        <div>
          <div class="ai-provider-name">${escapeHtml(pr.name)} <span class="ai-provider-meta">· ${escapeHtml(pr.runtime || "")}</span></div>
          <div class="ai-provider-meta">${pr.available ? "Binário instalado" : "Binário não encontrado em bin/"}</div>
        </div>
      </div>
      <div class="ai-model-list">
        ${pr.models.map((m) => `
          <div class="ai-model-row">
            <span class="ai-model-name">${escapeHtml(m.name)}</span>
            <span class="ai-model-state ${m.installed ? "ok" : "off"}">${m.installed ? "instalado" : "não instalado"}</span>
            <span class="ai-model-size">${aiFormatSize(m.sizeBytes)}</span>
          </div>`).join("")}
      </div>
    </div>`).join("")
    : '<p class="ai-empty">Nenhum motor de transcrição disponível.</p>';

  const llmBlock = llmProviders.length ? `
    <div class="ai-provider-card">
      <div class="ai-provider-head"><div class="ai-provider-name">Provedores de LLM configurados</div></div>
      <div class="ai-model-list">
        ${llmProviders.map((p) => `
          <div class="ai-model-row">
            <span class="ai-model-name">${escapeHtml(p.name)}</span>
            <span class="ai-model-state ${p.baseUrl ? "ok" : "off"}">${p.baseUrl ? "configurado" : "sem URL"}</span>
            <span class="ai-model-size">${escapeHtml(p.defaultModel || "modelo livre")}</span>
          </div>`).join("")}
      </div>
    </div>`
    : '<p class="ai-empty">Nenhum provedor LLM configurado.</p>';

  return `
    ${renderHardwareNoticeBanner()}
    <h4 class="ai-block-title">Modelos de Transcrição (ASR / Whisper)</h4>
    ${asrBlock}
    <h4 class="ai-block-title">Provedores de Linguagem (LLM)</h4>
    ${llmBlock}
    <div class="settings-actions">
      <button class="btn btn--primary" id="ai-md-select-file" type="button">Selecionar arquivo .bin</button>
      <button class="btn btn--secondary" id="ai-md-open-folder" type="button">Abrir pasta de modelos</button>
      <button class="btn btn--secondary" id="ai-md-check" type="button">Verificar novamente</button>
    </div>
    <p class="ai-note" id="ai-models-tab-hint">Modelos recomendados conforme memória disponível: <code>ggml-tiny.bin</code>, <code>ggml-base.bin</code> ou <code>ggml-small.bin</code>.</p>`;
}

function bindAiModels(panel) {
  const check = document.getElementById("ai-md-check");
  if (check) {
    check.addEventListener("click", () => withBusyButton(check, "Verificando…", async () => {
      aiState.status = await (await fetch("/api/ai/status")).json();
      renderAiPanelInto(panel);
      showSettingsToast("Modelos verificados");
    }));
  }

  const selFile = document.getElementById("ai-md-select-file");
  if (selFile) {
    selFile.addEventListener("click", () => withBusyButton(selFile, "Abrindo…", async () => {
      try {
        const res = await fetch("/api/ai/models/select-file", { method: "POST" });
        const data = await res.json();
        if (data.ok) {
          await loadAiData();
          renderAiPanelInto(panel);
          showSettingsToast(`Modelo selecionado: ${data.fileName || ""}`);
        } else if (!data.canceled) {
          showSettingsToast(data.error || "Seleção indisponível no modo servidor headless", true);
        }
      } catch {
        showSettingsToast("Erro ao selecionar modelo", true);
      }
    }));
  }

  const openDir = document.getElementById("ai-md-open-folder");
  if (openDir) {
    openDir.addEventListener("click", async () => {
      try { await fetch("/api/ai/models/open-folder", { method: "POST" }); } catch {}
    });
  }

  fetch("/api/ai/models/info")
    .then((r) => r.json())
    .then((info) => {
      const hint = document.getElementById("ai-models-tab-hint");
      if (hint && info && info.ok) {
        hint.innerHTML = `Pasta monitorada: <code>${escapeHtml(info.modelDir)}</code><br>Modelos suportados: <code>ggml-tiny.bin</code>, <code>ggml-base.bin</code>, <code>ggml-small.bin</code>.`;
      }
    })
    .catch(() => {});
}

// ---------- IA: Avançado ----------

function renderAiAdvanced() {
  const cfg = aiState.config;
  const ad = cfg.advanced;
  const cachedCount = aiState.subtitles
    ? (Array.isArray(aiState.subtitles.processed) ? aiState.subtitles.processed.length : aiState.subtitles.processed)
    : null;
  const vadSupported = !!(aiState.status?.transcription?.configured || {}).vadSupported;

  return `
    <h4 class="ai-block-title">Concorrência e Limites</h4>
    <div class="ai-field">
      <label class="ai-label" for="ai-ad-conc">Transcrições simultâneas (máx.)</label>
      <input class="ai-input ai-input-num" id="ai-ad-conc" type="number" min="1" max="8" value="${ad.maxConcurrentTranscriptions}">
    </div>
    <div class="ai-field">
      <label class="ai-label" for="ai-ad-heavy">Tarefas pesadas simultâneas (máx.)</label>
      <input class="ai-input ai-input-num" id="ai-ad-heavy" type="number" min="1" max="8" value="${ad.maxConcurrentAiJobs}">
      <p class="ai-field-desc">Limita execuções paralelas entre ffmpeg, whisper e correção LLM para proteger memória e reprodução.</p>
    </div>

    <hr class="ai-sep">
    <h4 class="ai-block-title">Transcrição (whisper.cpp)</h4>
    <div class="ai-field">
      <label class="ai-label" for="ai-ad-threads">Threads de CPU</label>
      <input class="ai-input ai-input-num" id="ai-ad-threads" type="number" min="0" max="16" value="${ad.transcriptionThreads || 0}">
      <p class="ai-field-desc"><code>0</code> deixa automático. Valores positivos passam <code>-t N</code>.</p>
    </div>
    <div class="ai-field ai-field-switch">
      <button class="switch ${vadSupported && cfg.transcription.vad !== false ? "on" : ""} ${vadSupported ? "" : "disabled"}" id="ai-ad-vad" type="button" role="switch" aria-checked="${vadSupported && cfg.transcription.vad !== false}" ${vadSupported ? "" : "disabled"}>
        <span class="switch-track"></span>
        <span class="switch-thumb"></span>
      </button>
      <div class="ai-switch-text">
        <label class="ai-label" for="ai-ad-vad">VAD — pular silêncio (silero)</label>
        <p class="ai-field-desc">${vadSupported
          ? "Ignora trechos sem voz para acelerar transcrições."
          : "Indisponível no build atual: requer o modelo silero (<code>ggml-silero-vad.bin</code>)."}</p>
      </div>
    </div>

    <hr class="ai-sep">
    <h4 class="ai-block-title">Tempo Limite LLM</h4>
    <div class="ai-field">
      <label class="ai-label" for="ai-ad-timeout">Timeout de conexão (segundos)</label>
      <input class="ai-input ai-input-num" id="ai-ad-timeout" type="number" min="1" max="120" value="${Math.round(ad.llmTimeoutMs / 1000)}">
    </div>

    ${lpDirtySaveBar({ saveId: "ai-ad-save" })}

    <hr class="ai-sep">
    <div class="settings-danger-card" style="padding:16px;border-radius:var(--lp-radius-md);">
      <h4 class="ai-block-title settings-danger-heading">Zona Crítica de IA e Cache de Legendas</h4>
      <p class="ai-field-desc" style="margin-bottom:12px;">Legendas processadas: <strong>${cachedCount ?? "—"}</strong>. Excluir legendas ou redefinir configurações de IA não afeta seus arquivos de vídeo ou progresso de aulas.</p>
      <div class="settings-actions">
        <button class="btn btn--danger" id="ai-ad-clearcache" type="button">Excluir todas as legendas</button>
        <button class="btn btn--danger" id="ai-ad-reset" type="button">Limpar configurações de IA</button>
      </div>
    </div>
    <p class="ai-inline-msg ok" id="ai-ad-msg" role="status" aria-live="polite" hidden></p>`;
}

function bindAiAdvanced(panel) {
  const cfg = aiState.config;
  const conc = document.getElementById("ai-ad-conc");
  const heavy = document.getElementById("ai-ad-heavy");
  const timeout = document.getElementById("ai-ad-timeout");
  const threads = document.getElementById("ai-ad-threads");
  const vad = document.getElementById("ai-ad-vad");
  const onEdit = () => markSettingsDirty(restoreAiFromSnapshot);

  [conc, heavy, timeout, threads].forEach((el) => {
    if (el) el.addEventListener("input", onEdit);
  });

  if (vad && !vad.disabled) {
    vad.addEventListener("click", () => {
      const current = cfg.transcription.vad !== undefined ? cfg.transcription.vad : true;
      cfg.transcription.vad = !current;
      vad.classList.toggle("on", cfg.transcription.vad);
      vad.setAttribute("aria-checked", String(cfg.transcription.vad));
      onEdit();
    });
  }

  const save = document.getElementById("ai-ad-save");
  save.addEventListener("click", () => withBusyButton(save, "Salvando…", async () => {
    cfg.advanced.maxConcurrentTranscriptions = Math.min(8, Math.max(1, Math.floor(Number(conc.value) || 1)));
    cfg.advanced.maxConcurrentAiJobs = Math.min(8, Math.max(1, Math.floor(Number(heavy.value) || 1)));
    cfg.advanced.llmTimeoutMs = Math.min(120000, Math.max(1000, Math.floor((Number(timeout.value) || 15) * 1000)));
    cfg.advanced.transcriptionThreads = Math.min(16, Math.max(0, Math.floor(Number(threads && threads.value) || 0)));
    try {
      await saveAiPatch({ advanced: cfg.advanced, transcription: { vad: cfg.transcription.vad } });
      aiMsg("ai-ad-msg", "ok", "Configurações avançadas salvas.");
      showSettingsToast("Avançado IA salvo");
    } catch (err) {
      aiMsg("ai-ad-msg", "error", err.message);
    }
  }));

  const clearCache = document.getElementById("ai-ad-clearcache");
  if (clearCache) {
    clearCache.addEventListener("click", () => {
      openConfirmDialog({
        title: "Excluir todas as legendas?",
        message: "Todas as legendas geradas serão apagadas e regeneradas quando solicitadas novamente.",
        confirmLabel: "Excluir",
        cancelLabel: "Cancelar",
        danger: true,
        onConfirm: async () => {
          try {
            const res = await fetch("/api/subtitles/clear", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ all: true }),
            });
            if (!res.ok) throw new Error("Falha ao excluir legendas");
            await loadAiData();
            renderAiPanelInto(panel);
            aiMsg("ai-ad-msg", "ok", "Cache de legendas excluído.");
            showSettingsToast("Legendas excluídas");
          } catch (err) {
            aiMsg("ai-ad-msg", "error", err.message);
          }
        },
      });
    });
  }

  const reset = document.getElementById("ai-ad-reset");
  reset.addEventListener("click", () => {
    openConfirmDialog({
      title: "Limpar configurações de IA?",
      message: "Todas as configurações de IA (provedores, chaves e preferências) voltarão ao padrão.",
      confirmLabel: "Limpar",
      cancelLabel: "Cancelar",
      danger: true,
      onConfirm: async () => {
        await fetch("/api/ai/reset", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirm: true }),
        });
        await loadAiData();
        aiState.editingProviderId = null;
        aiState.form = null;
        renderAiPanelInto(panel);
        showSettingsToast("Configurações de IA restauradas");
      },
    });
  });
}

window.renderSettings = renderSettings;
window.startCapture = startCapture;
window.stopCapture = stopCapture;
