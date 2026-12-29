// Player de Vídeo: Controles Customizados, Web Audio GainNode, Tracking e Fallback de Transcoding
// ---------- Fallback de compatibilidade (transcoding) ----------
// Quando o formato original falha no <video>, o servidor provê uma versão
// MP4/H.264/AAC. O MESMO elemento é reutilizado (preserva o GainNode/Web Audio
// e os listeners de progresso); o transcode pode estar em andamento, então o
// arquivo é servido em crescimento e a posição é retomada quando o trecho
// correspondente virar reproduzível (spec 26/27).
function retryOriginal(el, video) {
  setPlayerStatus("");
  hidePreparingBadge();
  el.removeAttribute("data-fallback");
  el.dataset.retryOriginal = "1";
  el.src = mediaUrl(video.path, video.libId);
  el.load();
}

function canResumeAt(el, target) {
  if (Number.isFinite(el.duration) && el.duration > 0 && target < el.duration) {
    return true;
  }
  for (let i = 0; i < el.buffered.length; i++) {
    if (el.buffered.start(i) <= target && target <= el.buffered.end(i)) {
      return true;
    }
  }
  return false;
}

async function prepareTranscoded(video, el, saved) {
  showPreparingBadge();
  const fail = (message) => {
    hidePreparingBadge();
    setPlayerStatus(message || "Não foi possível preparar a versão compatível deste vídeo.", () => retryOriginal(el, video));
  };
  try {
    const res = await fetch(`/api/video/fallback?path=${encodeURIComponent(video.path)}${libQuery(video)}`);
    const data = await res.json().catch(() => null);
    if (!data) throw new Error("no response");
    if (data.error) return fail(data.message);
    if (data.compatible) {
      // O servidor (ffprobe) diz que o original é reproduzível: tenta de novo.
      retryOriginal(el, video);
      return;
    }

    const wasPlaying = !el.paused && !el.ended;
    const resumeAt =
      saved && saved.position > 3 && saved.position < (saved.duration || Infinity) - 2
        ? saved.position
        : 0;

    el.dataset.fallback = "1";
    el.dataset.resume = String(resumeAt);

    // Retoma assim que o trecho virar buffered (transcode em andamento) e
    // garante volume/mute/ganho após a troca de fonte (spec 27).
    const onReady = () => {
      // Listener órfão (falha → retry do original): não age mais.
      if (el.dataset.fallback !== "1" || el.dataset.retryOriginal === "1") return;
      const target = parseFloat(el.dataset.resume || "0") || 0;
      if (target > 0 && canResumeAt(el, target)) {
        try {
          el.currentTime = target;
        } catch {}
        el.removeAttribute("data-resume");
        applyVolumePrefs(el);
        if (wasPlaying) {
          resumeAudio();
          el.play().catch(() => {});
        }
        hidePreparingBadge();
        el.removeEventListener("loadedmetadata", onReady);
        el.removeEventListener("progress", onReady);
      } else if (target === 0) {
        applyVolumePrefs(el);
        if (wasPlaying) {
          resumeAudio();
          el.play().catch(() => {});
        }
        hidePreparingBadge();
        el.removeEventListener("loadedmetadata", onReady);
        el.removeEventListener("progress", onReady);
      }
    };
    el.addEventListener("loadedmetadata", onReady);
    el.addEventListener("progress", onReady);
    el.addEventListener("playing", () => hidePreparingBadge(), { once: true });

    el.src = data.url;
    el.load();
  } catch {
    fail();
  } finally {
    fallbackPreparing = false;
  }
}

function showPreparingBadge() {
  const badge = document.getElementById("player-preparing");
  if (badge) badge.hidden = false;
}

function hidePreparingBadge() {
  const badge = document.getElementById("player-preparing");
  if (badge) badge.hidden = true;
}

// BUG-006: observabilidade de falha ao salvar progresso. Antes o fetch era
// engolido em silêncio (.catch(() => {})); agora uma falha loga um warn
// throttled no console e liga um badge discreto no player. O retry é
// implícito: o próximo save (timeupdate com throttle de 5s) re-tenta e
// desliga o badge quando volta a funcionar. Nada bloqueia a reprodução.
let progressSaveWarnAt = 0;
function reportProgressSaveError(err) {
  const now = Date.now();
  if (now - progressSaveWarnAt > 15000) {
    progressSaveWarnAt = now;
    console.warn("[PROGRESSO] falha ao salvar progresso:", err);
  }
  const badge = document.getElementById("progress-save-warning");
  if (badge) badge.hidden = false;
}
function hideProgressSaveWarning() {
  const badge = document.getElementById("progress-save-warning");
  if (badge) badge.hidden = true;
}

// Aplica a velocidade salva ao elemento e sincroniza o seletor. Browsers
// resetam `playbackRate` para 1 ao carregar novo recurso (src/load), por
// isso é reaplicada a cada carregamento de metadados.
function applySavedSpeed(videoEl) {
  const savedSpeed = parseFloat(
    localStorage.getItem("course-player-speed") || "1",
  );
  const rate = Number.isFinite(savedSpeed) && savedSpeed > 0 ? savedSpeed : 1;
  if (videoEl && videoEl.playbackRate !== rate) videoEl.playbackRate = rate;
  updateSpeedLabel(videoEl);
}

// ---------- Ícones SVG dos controles do player ----------
function svgIcon(paths, size = 18) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true">${paths}</svg>`;
}
const ICON_PLAY = svgIcon('<path d="M8 5v14l11-7z"/>');
const ICON_PAUSE = svgIcon('<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>');
const ICON_PLAY_CENTER = svgIcon('<path d="M8 5v14l11-7z"/>', 30);
const ICON_PAUSE_CENTER = svgIcon('<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>', 30);
const ICON_VOLUME_UP = svgIcon('<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05A4.47 4.47 0 0 0 16.5 12zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>');
const ICON_VOLUME_DOWN = svgIcon('<path d="M18.5 12A4.5 4.5 0 0 0 16 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM9 4.27L5.27 8H1v8h4l5 5V4.27z"/>');
const ICON_VOLUME_MUTED = svgIcon('<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>');
const ICON_FULLSCREEN = svgIcon('<path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/>');
const ICON_FULLSCREEN_EXIT = svgIcon('<path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z"/>');
// Modo teatro (monitor): alterna entre a experiência de tela ampla e a normal.
const ICON_THEATER = svgIcon('<path d="M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l1.6 2.5h-3.2L13 17H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm0 2v8h16V7H4z"/>');
// Sumário (lista): abre/fecha o painel lateral do curso no modo teatro.
const ICON_SUMMARY = svgIcon('<path d="M4 6h9v2H4V6zm0 5h9v2H4v-2zm0 5h9v2H4v-2zm12-10h2v2h-2V6zm2 5h-2v2h2v-2zm0 5h-2v2h2v-2z"/>');
// Legendas: ícone do botão CC (barra do player); o status é um dot anexo.
const ICON_SUBTITLE = svgIcon('<path d="M4 6h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-4l-2 2.5L12 19H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm2 4v2h4v-2H6zm6 0v2h6v-2h-6zM6 14v2h3v-2H6z"/>');
// ⋮ (mais opções): abre o menu de ações avançadas (teatro, sumário).
const ICON_MORE = svgIcon('<path d="M12 7.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>');
const ICON_COMPLETE_CHECK = '<svg class="complete-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
const ICON_COMPLETE_CIRCLE = '<svg class="complete-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle></svg>';
const PLAYER_ICON_FLAG_OUTLINE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>';
const PLAYER_ICON_FLAG_FILLED = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>';

function syncMobileLessonFlagBtn(videoOrFlag) {
  const btn = document.getElementById("lesson-review-flag-btn");
  if (!btn) return;
  let isRev;
  if (typeof videoOrFlag === "boolean") {
    isRev = videoOrFlag;
  } else {
    const v = videoOrFlag || (typeof state !== "undefined" ? (state.currentVideoNode || state.currentVideo) : null);
    isRev = !!(v && typeof isLessonReview === "function" && isLessonReview(v.path, v.libId));
  }
  btn.classList.toggle("is-active", isRev);
  btn.setAttribute("aria-pressed", String(isRev));
  const label = isRev ? "Remover de Revisar depois" : "Marcar aula para revisar depois";
  btn.setAttribute("aria-label", label);
  btn.title = label;
  btn.innerHTML = isRev ? PLAYER_ICON_FLAG_FILLED : PLAYER_ICON_FLAG_OUTLINE;
}

function volumeIcon(state) {
  if (state === 0) return ICON_VOLUME_MUTED;
  if (state >= 1) return ICON_VOLUME_UP;
  return ICON_VOLUME_DOWN;
}

// ---------- Pipeline de Áudio Nativo (Web Audio API) ----------
// Pipeline inteligente permanente e transparente:
// videoEl -> sourceNode -> DynamicsCompressorNode -> GainNode -> destination
// - DynamicsCompressorNode (Normalizador nativo): atenua picos e equilibra falas
//   baixas automaticamente em todas as aulas, sem intervenção do usuário.
// - GainNode: controla o volume base (0–100%) e amplifica ganho extra (100–200%).
// Cadeia DSP de Processamento Vocal e Normalização Profunda (Broadcast Vocal DSP):
// videoEl -> sourceNode -> highPassFilter -> roomFilter -> presenceFilter -> preGainNode -> compressorNode -> gainNode -> limiterNode -> destination
// 1. highPassFilter (85 Hz / 115 Hz no modo anti-eco): elimina sub-graves inaudíveis (vibração de mesa, ar, hum 60 Hz) e libera potência para a fala.
// 2. roomFilter (360 Hz, -5.5 dB ativado / 0 dB neutro): atenua ressonância de sala cavernosa ("som de caixa/eco").
// 3. presenceFilter (3.0 kHz, +3.5 dB): realça consoantes e inteligibilidade fonética da voz humana.
// 4. preGainNode (+6.8 dB / ~2.2x): pré-amplifica sinais gravados com ganho de entrada fraco.
// 5. compressorNode (-34 dB): puxa vozes distantes e uniformiza a dinâmica das aulas.
// 6. gainNode: volume do usuário (0–100%) e ganho manual ampliado até 300%.
// 7. limiterNode (-1 dBFS): barreira true-peak que elimina qualquer risco de distorção ou clipping.
let audioCtx = null;
let highPassFilter = null;
let roomFilter = null;
let presenceFilter = null;
let preGainNode = null;
let compressorNode = null;
let gainNode = null;
let limiterNode = null;
let sourceNode = null;
let sourceEl = null;

const WEB_AUDIO_OK = !!(window.AudioContext || window.webkitAudioContext);

const VOLUME_KEY = "course-player-volume"; // 0–100 (volume nativo)
const GAIN_KEY = "course-player-gain"; // 100–300 (ganho extra ampliado via Web Audio)
const MUTED_KEY = "course-player-muted"; // "1"|"0" (estado de mudo)
const DEREVERB_KEY = "course-player-dereverb"; // "1"|"0" (redução de eco/ressonância)

function getMutedPref() {
  return localStorage.getItem(MUTED_KEY) === "1";
}

function setMutedPref(muted) {
  localStorage.setItem(MUTED_KEY, muted ? "1" : "0");
}

function getDeReverbPref() {
  return localStorage.getItem(DEREVERB_KEY) === "1";
}

function setDeReverbPref(active) {
  localStorage.setItem(DEREVERB_KEY, active ? "1" : "0");
}

function applyDeReverb(active, videoEl) {
  setDeReverbPref(active);
  if (videoEl) ensureAudioGraph(videoEl);
  if (audioCtx) {
    const now = audioCtx.currentTime;
    if (roomFilter) {
      roomFilter.gain.setTargetAtTime(active ? -7.0 : 0, now, 0.02);
    }
    if (highPassFilter) {
      highPassFilter.frequency.setTargetAtTime(active ? 115 : 85, now, 0.02);
    }
    if (preGainNode) {
      preGainNode.gain.setTargetAtTime(active ? 1.0 : 2.2, now, 0.02);
    }
    if (compressorNode) {
      compressorNode.threshold.setTargetAtTime(active ? -20 : -34, now, 0.02);
    }
    resumeAudio();
  }
}

function getVolumePrefs() {
  const volume = parseFloat(localStorage.getItem(VOLUME_KEY) || "100");
  const gain = parseFloat(localStorage.getItem(GAIN_KEY) || "100");
  return {
    volume: Number.isFinite(volume) ? Math.max(0, Math.min(100, volume)) : 100,
    gain: Number.isFinite(gain) ? Math.max(100, Math.min(300, gain)) : 100,
  };
}

function setVolumePrefs(base, gainPct) {
  localStorage.setItem(VOLUME_KEY, String(Math.round(base)));
  localStorage.setItem(GAIN_KEY, String(Math.round(gainPct)));
}

function ensureAudioGraph(videoEl) {
  if (!videoEl || !WEB_AUDIO_OK) return;
  const prefs = getVolumePrefs();
  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    audioCtx = new Ctor();

    // 1. High-Pass Filter (85 Hz) — elimina ruídos graves indesejados e economiza potência
    highPassFilter = audioCtx.createBiquadFilter();
    highPassFilter.type = "highpass";
    highPassFilter.frequency.value = 85;
    highPassFilter.Q.value = 0.707;

    // 2. Anti-Ressonância / Room De-Echo (360 Hz) — atenua ressonância cavernosa de sala
    roomFilter = audioCtx.createBiquadFilter();
    roomFilter.type = "peaking";
    roomFilter.frequency.value = 360;
    roomFilter.Q.value = 1.4;
    roomFilter.gain.value = 0;

    if (getDeReverbPref()) {
      roomFilter.gain.value = -7.0;
      highPassFilter.frequency.value = 115;
    }

    // 3. Presence Filter (3 kHz, +3.5 dB) — inteligibilidade e nitidez de consoantes da fala
    presenceFilter = audioCtx.createBiquadFilter();
    presenceFilter.type = "peaking";
    presenceFilter.frequency.value = 3000;
    presenceFilter.Q.value = 1.2;
    presenceFilter.gain.value = 3.5;

    // 4. Pré-amplificação de sinais fracos (+6.8 dB / ~2.2x)
    preGainNode = audioCtx.createGain();
    preGainNode.gain.value = 2.2;

    // 5. Normalizador de dinâmica profundo (-34 dB) — nivela vozes baixas e atenua picos
    compressorNode = audioCtx.createDynamicsCompressor();
    compressorNode.threshold.value = -34;
    compressorNode.knee.value = 30;
    compressorNode.ratio.value = 12;
    compressorNode.attack.value = 0.003;
    compressorNode.release.value = 0.25;

    if (getDeReverbPref()) {
      preGainNode.gain.value = 1.0;
      compressorNode.threshold.value = -20;
    }

    // 6. Volume do usuário e ganho extra até 300%
    gainNode = audioCtx.createGain();
    gainNode.gain.value = prefs.gain / 100;

    // 7. True-Peak Brickwall Limiter (-1 dBFS) — proteção absoluta contra clipping e distorção
    limiterNode = audioCtx.createDynamicsCompressor();
    limiterNode.threshold.value = -1.0;
    limiterNode.knee.value = 0;
    limiterNode.ratio.value = 20;
    limiterNode.attack.value = 0.001;
    limiterNode.release.value = 0.05;

    // Conexão sequencial da cadeia DSP:
    // highPass -> roomFilter -> presence -> preGain -> compressor -> gain -> limiter -> destination
    highPassFilter.connect(roomFilter);
    roomFilter.connect(presenceFilter);
    presenceFilter.connect(preGainNode);
    preGainNode.connect(compressorNode);
    compressorNode.connect(gainNode);
    gainNode.connect(limiterNode);
    limiterNode.connect(audioCtx.destination);

    resumeAudio();
  } else if (gainNode) {
    gainNode.gain.value = prefs.gain / 100;
  }

  // Troca de aula: o elemento mudou → conecta a fonte na entrada da cadeia DSP
  if (sourceEl !== videoEl) {
    if (sourceNode) {
      try {
        sourceNode.disconnect();
      } catch {}
      sourceNode = null;
    }
    try {
      sourceNode = audioCtx.createMediaElementSource(videoEl);
      sourceNode.connect(highPassFilter || preGainNode || compressorNode || gainNode);
      sourceEl = videoEl;
    } catch (err) {
      sourceNode = null;
      sourceEl = null;
    }
  }
}

async function resumeAudio() {
  if (audioCtx && audioCtx.state === "suspended") {
    try {
      await audioCtx.resume();
    } catch {}
  }
}

function detachAudioSource(videoEl) {
  // Aceita chamada sem argumento (troca de rota em route()): apenas zera as
  // referências ao source antigo. O elemento foi destruído pelo re-render,
  // então o disconnect já é desnecessário; o próximo ensureAudioGraph recria
  // o source para o novo elemento.
  if (videoEl && sourceEl === videoEl && sourceNode) {
    try {
      sourceNode.disconnect();
    } catch {}
  }
  sourceNode = null;
  sourceEl = null;
}

function applyVolumePrefs(videoEl) {
  if (!videoEl) return;
  const prefs = getVolumePrefs();
  videoEl.volume = Math.min(1, prefs.volume / 100);
  // Restaura o estado de mudo do usuário (persistido em localStorage, fora do
  // arquivo de progresso das aulas — preferências de volume não se misturam
  // com os dados de progresso).
  videoEl.muted = getMutedPref();
  ensureAudioGraph(videoEl);
  updateVolumeUI(videoEl);
}

function updateVolumeUI(videoEl) {
  const btn = document.getElementById("pc-vol-btn");
  if (!btn) return;
  const label = document.getElementById("pc-vol-label");
  const badge = document.getElementById("pc-extra-badge");
  const icon = document.getElementById("pc-vol-icon");
  const prefs = getVolumePrefs();

  // Sem suporte a Web Audio o ganho extra não é aplicado na prática; mostra
  // só o volume nativo para o badge/label não prometerem um boost inexistente.
  const gainFactor = WEB_AUDIO_OK ? prefs.gain / 100 : 1;
  const eff = (videoEl ? videoEl.volume : 1) * gainFactor;
  const pct = Math.round(eff * 100);
  const extraActive = WEB_AUDIO_OK && prefs.gain > 100;
  if (label) {
    label.textContent = `${pct}%`;
    // Densidade: em volume efetivo 100% (sem ganho extra) o 🔊 sozinho basta;
    // o percentual aparece só quando difere (volume reduzido ou ganho aplicado).
    label.hidden = pct === 100;
  }
  if (badge) {
    if (extraActive) {
      badge.hidden = false;
      badge.textContent = "EXTRA";
      badge.title = `Ganho extra ativo — ${prefs.gain}% (${prefs.gain - 100}% acima do normal)`;
    } else {
      badge.hidden = true;
      badge.textContent = "";
    }
  }
  btn.classList.toggle("extra", extraActive);
  if (icon) {
    const muted = videoEl ? videoEl.muted : false;
    const vol = videoEl ? videoEl.volume : 1;
    icon.innerHTML = volumeIcon(muted || vol <= 0.001 ? 0 : vol >= 1 ? 1 : 2);
  }
  const extra = WEB_AUDIO_OK && prefs.gain > 100 ? prefs.gain - 100 : 0;
  const dereverbActive = WEB_AUDIO_OK && getDeReverbPref();
  btn.setAttribute(
    "aria-label",
    `Volume ${pct}%${extra > 0 ? `, ganho extra de ${extra}%` : ""}${
      dereverbActive ? ", redução de eco ativa" : ""
    }${
      videoEl && videoEl.muted ? ", mutado" : ""
    }`,
  );
}

function updateSpeedLabel(videoEl) {
  const btn = document.getElementById("pc-speed-btn");
  if (!btn) return;
  const rate = (videoEl && videoEl.playbackRate) || 1;
  const text = `${rate % 1 ? rate.toFixed(2).replace(/0$/, "") : rate}×`;
  btn.textContent = text;
  btn.setAttribute("aria-label", `Velocidade de reprodução ${text}`);
  const menu = document.getElementById("pc-speed-menu");
  if (menu) {
    menu.querySelectorAll(".pc-speed-item").forEach((item) => {
      const r = parseFloat(item.dataset.rate);
      item.classList.toggle("active", Math.abs(r - rate) < 0.01);
    });
  }
}

async function togglePlay(videoEl) {
  if (!videoEl) return;
  if (videoEl.paused) {
    ensureAudioGraph(videoEl);
    await resumeAudio();
    videoEl.play().catch(() => {});
  } else {
    videoEl.pause();
  }
}

const PLAYER_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

function syncSheetSpeed(sheet, video) {
  const rate = video.playbackRate;
  const label = rate === 1 ? "Normal" : rate + "×";
  sheet.querySelector('[data-page="speed"] span').textContent = label;
  sheet.querySelector("output").textContent = rate + "×";
  sheet.querySelector("small").textContent = rate === 1 ? label : "Velocidade de reprodução";
  sheet.querySelector("input").value = rate;
  sheet.querySelector(".pc-minus").disabled = rate <= 0.5;
  sheet.querySelector(".pc-plus").disabled = rate >= 2;
  sheet.querySelectorAll(".pc-chips button").forEach(chip => {
    chip.setAttribute("aria-pressed", String(Number(chip.dataset.rate) === rate));
  });
}

function playerSheetRoot() {
  const speed = svgIcon('<path d="M12 3a10 10 0 0 0-8 16h16A10 10 0 0 0 12 3zm0 2a8 8 0 0 1 7 12H5a8 8 0 0 1 7-12zm5 3-6 4a2 2 0 1 0 3 2z"/>');
  const text = svgIcon('<path d="M3 5h13v3h-5v12H8V8H3zm11 5h8v2h-3v8h-2v-8h-3z"/>');
  return [
    ["speed", speed, "Velocidade"],
    ["tracks", ICON_SUBTITLE, "Legendas"],
    ["style", text, "Aparência das legendas"],
    ["summary", ICON_SUMMARY, "Lista de aulas"],
    ["clear-progress", svgIcon('<path d="M6 6V4h4V2h4v2h5v2H6zm1 2h11l-1 13H8zm3 2v9h1v-9zm4 0v9h1v-9z"/>'), "Limpar progresso"],
  ].map(([page, icon, label]) =>
    `<button type="button" data-page="${page}">${icon}${label}<span></span></button>`
  ).join("");
}

function openPlayerSheet(btn, video) {
  const sheet = document.createElement("dialog");
  sheet.className = "pc-sheet";
  sheet.setAttribute("aria-labelledby", "pc-sheet-title");
  sheet.innerHTML = `
    <div class="pc-handle" aria-hidden="true"></div>
    <header><button type="button" aria-label="Voltar" class="pc-back">‹</button>
      <h2 id="pc-sheet-title" tabindex="-1"></h2>
      <button type="button" aria-label="Fechar" class="pc-close">×</button></header>
    <div class="pc-pages">
      <section data-view="root">${playerSheetRoot()}</section>
      <section data-view="speed" hidden>
        <output></output><small></small>
        <div class="pc-rate">
          <button class="pc-minus" aria-label="Diminuir velocidade">−</button>
          <input type="range" aria-label="Velocidade" min="0.5" max="2" step="0.25">
          <button class="pc-plus" aria-label="Aumentar velocidade">+</button>
        </div>
        <div class="pc-chips">${PLAYER_SPEEDS.map(r =>
          `<button data-rate="${r}">${r}×</button>`).join("")}</div>
      </section>
      <section data-view="tracks" hidden>
        <button type="button" data-page="style">Personalizar aparência</button>
      </section>
      <section data-view="style" hidden></section>
    </div>`;
  btn.closest(".player-ui").append(sheet);
  const find = selector => sheet.querySelector(selector);
  const back = find(".pc-back");
  const title = find("h2");
  const stack = [];
  const titles = { root: "Configurações", speed: "Velocidade", tracks: "Legendas", style: "Aparência das legendas" };
  const tracks = document.getElementById("pc-more-cc-group");
  const panel = document.getElementById("subtitle-style-panel");
  const originalParent = panel.parentNode;
  const menu = tracks.parentNode;
  const nextItem = tracks.nextSibling;
  find('[data-page="tracks"] span').id = "pc-track-summary";
  const syncSpeed = () => syncSheetSpeed(sheet, video);
  video.addEventListener("ratechange", syncSpeed);
  syncSpeed();
  const slider = find("input");
  slider.oninput = () => {
    video.playbackRate = slider.valueAsNumber;
    localStorage.setItem("course-player-speed", slider.value);
    updateSpeedLabel(video);
    syncSpeed();
  };
  find(".pc-rate").onclick = e => {
    if (!e.target.matches("button")) return;
    changePlaybackSpeed(video, e.target.matches(".pc-minus") ? -1 : 1);
    syncSpeed();
  };
  find(".pc-chips").onclick = e => {
    if (!e.target.matches("button")) return;
    slider.value = e.target.dataset.rate;
    slider.oninput();
  };
  find('[data-view="tracks"]').prepend(tracks);
  find('[data-view="style"]').append(panel);

  function show(page) {
    for (const section of sheet.querySelectorAll("section[data-view]")) {
      section.hidden = section.dataset.view !== page;
    }
    back.hidden = page === "root";
    title.textContent = titles[page];
    panel.hidden = page !== "style";
    if (!panel.hidden) renderSubtitleStyleView(panel, "root");
    find('[data-page="tracks"] span').textContent =
      tracks.querySelector("[data-cc].is-active")?.textContent || "Desativado";
    find(".pc-pages").scrollTop = 0;
    if (page === "speed") {
      const active = find('.pc-chips [aria-pressed="true"]');
      if (active) find(".pc-chips").scrollLeft = active.offsetLeft - sheet.clientWidth / 2;
    }
    title.focus({ preventScroll: true });
  }

  function close() {
    if (!sheet.open) return;
    sheet.close();
    video.removeEventListener("ratechange", syncSpeed);
    panel.hidden = true;
    originalParent.append(panel);
    menu.insertBefore(tracks, nextItem);
    btn.setAttribute("aria-expanded", "false");
    sheet.remove();
  }
  sheet.oncancel = e => { e.preventDefault(); close(); };
  sheet.onkeydown = e => {
    if (["Escape", " ", "Enter"].includes(e.key)) e.stopPropagation();
  };
  sheet.onclick = e => {
    if (e.target === sheet && e.clientY < sheet.getBoundingClientRect().top) return close();
    if (e.target.closest(".pc-close")) return close();
    if (e.target.closest(".pc-back")) {
      if (!panel.hidden && panel.querySelector("#ssp-back-btn")) {
        return renderSubtitleStyleView(panel, "root");
      }
      return show(stack.pop());
    }
    if (e.target.closest("[data-cc]")) {
      title.focus({ preventScroll: true });
      return;
    }
    const next = e.target.closest("[data-page]")?.dataset.page;
    if (next === "clear-progress") {
      close();
      confirmClearCurrentCourseProgress();
    } else if (next === "summary") {
      close();
      toggleSummaryPanel();
    } else if (next) {
      stack.push(find("section:not([hidden])").dataset.view);
      show(next);
    }
  };
  const handle = find(".pc-handle");
  let start;
  handle.onpointerdown = e => {
    start = e.clientY;
    handle.setPointerCapture(e.pointerId);
  };
  handle.onpointerup = e => { if (e.clientY - start > 48) close(); };
  btn.setAttribute("aria-expanded", "true");
  fitPlayerSheet(sheet, video);
  sheet.showModal();
  show("root");
}

function fitPlayerSheet(sheet, video) {
  const bottom = video.getBoundingClientRect().bottom;
  sheet.style.setProperty("--sheet-room", Math.max(innerHeight * .35, innerHeight - bottom - 6) + "px");
}

function closePlayerPopovers() {
  let closed = false;
  const volPop = document.getElementById("pc-vol-pop");
  const volBtn = document.getElementById("pc-vol-btn");
  const speedMenu = document.getElementById("pc-speed-menu");
  const speedBtn = document.getElementById("pc-speed-btn");
  const ccMenu = document.getElementById("pc-cc-menu");
  const ccBtn = document.getElementById("pc-cc-btn");
  const moreMenu = document.getElementById("pc-more-menu");
  const moreBtn = document.getElementById("pc-more-btn");
  [volPop, speedMenu, ccMenu, moreMenu].forEach((p) => {
    if (p) {
      p.style.right = "";
      p.style.maxHeight = "";
      p.style.overflowY = "";
    }
  });
  if (volPop && !volPop.hidden) {
    volPop.hidden = true;
    volBtn?.setAttribute("aria-expanded", "false");
    closed = true;
  }
  if (speedMenu && !speedMenu.hidden) {
    speedMenu.hidden = true;
    speedBtn?.setAttribute("aria-expanded", "false");
    closed = true;
  }
  if (ccMenu && !ccMenu.hidden) {
    ccMenu.hidden = true;
    ccBtn?.setAttribute("aria-expanded", "false");
    closed = true;
  }
  if (moreMenu && !moreMenu.hidden) {
    moreMenu.hidden = true;
    moreBtn?.setAttribute("aria-expanded", "false");
    closed = true;
  }
  return closed;
}

// Mantém o popover aberto 100% contido nos limites do player (sem corte por overflow: hidden)
function constrainPopover(popoverEl) {
  if (!popoverEl || popoverEl.hidden) return;
  const wrap = document.getElementById("player-wrap");
  if (!wrap) return;
  popoverEl.style.right = "";
  popoverEl.style.maxHeight = "";
  popoverEl.style.overflowY = "";

  const wrapRect = wrap.getBoundingClientRect();
  const popRect = popoverEl.getBoundingClientRect();

  if (popRect.left < wrapRect.left + 8) {
    const shift = (wrapRect.left + 8) - popRect.left;
    popoverEl.style.right = `-${shift}px`;
  }
  if (popRect.top < wrapRect.top + 8) {
    const maxH = Math.max(100, popRect.bottom - (wrapRect.top + 8));
    popoverEl.style.maxHeight = `${maxH}px`;
    popoverEl.style.overflowY = "auto";
  }
}

let activeWakeLock = null;
let wakeLockCleanup = null;

async function acquireScreenWakeLock(videoEl) {
  if (
    typeof navigator === "undefined" ||
    !navigator.wakeLock ||
    typeof navigator.wakeLock.request !== "function"
  ) {
    return;
  }
  if (!videoEl || videoEl.paused || videoEl.ended) return;
  if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
  if (activeWakeLock && !activeWakeLock.released) return;
  try {
    const sentinel = await navigator.wakeLock.request("screen");
    activeWakeLock = sentinel;
    sentinel.addEventListener?.("release", () => {
      if (activeWakeLock === sentinel) activeWakeLock = null;
    });
  } catch {
    // Bloqueado pelo sistema (economia de bateria / aba em segundo plano)
  }
}

function releaseScreenWakeLock() {
  if (activeWakeLock) {
    const s = activeWakeLock;
    activeWakeLock = null;
    try {
      s.release?.().catch?.(() => {});
    } catch {}
  }
}

function setupWakeLock(videoEl) {
  if (wakeLockCleanup) {
    wakeLockCleanup();
    wakeLockCleanup = null;
  }
  if (!videoEl) return;
  const onPlay = () => acquireScreenWakeLock(videoEl);
  const onPause = () => releaseScreenWakeLock();
  const onVis = () => {
    if (document.visibilityState === "visible" && !videoEl.paused) {
      acquireScreenWakeLock(videoEl);
    } else if (document.visibilityState !== "visible") {
      releaseScreenWakeLock();
    }
  };
  videoEl.addEventListener("play", onPlay);
  videoEl.addEventListener("pause", onPause);
  videoEl.addEventListener("ended", onPause);
  document.addEventListener("visibilitychange", onVis);
  wakeLockCleanup = () => {
    videoEl.removeEventListener("play", onPlay);
    videoEl.removeEventListener("pause", onPause);
    videoEl.removeEventListener("ended", onPause);
    document.removeEventListener("visibilitychange", onVis);
    releaseScreenWakeLock();
  };
  if (!videoEl.paused) acquireScreenWakeLock(videoEl);
}

function setupMediaSession(videoEl, video, prev, next) {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !videoEl || !video) {
    return;
  }
  const ms = navigator.mediaSession;
  try {
    if (typeof MediaMetadata === "function") {
      const course = state && state.currentCourseNode;
      const artist = course ? (course.title || course.name || "Local Player") : "Local Player";
      ms.metadata = new MediaMetadata({
        title: lessonTitle(video),
        artist,
        album: "Local Player",
      });
    }
  } catch {}

  const safeAction = (name, handler) => {
    try {
      ms.setActionHandler(name, handler);
    } catch {}
  };

  safeAction("play", () => { videoEl.play().catch(() => {}); });
  safeAction("pause", () => { videoEl.pause(); });
  safeAction("seekbackward", (details) => {
    const step = (details && Number(details.seekOffset)) || 10;
    videoEl.currentTime = Math.max(0, (videoEl.currentTime || 0) - step);
  });
  safeAction("seekforward", (details) => {
    const step = (details && Number(details.seekOffset)) || 10;
    const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : Infinity;
    videoEl.currentTime = Math.min(dur, (videoEl.currentTime || 0) + step);
  });
  safeAction("seekto", (details) => {
    if (details && Number.isFinite(details.seekTime)) {
      videoEl.currentTime = Math.max(0, details.seekTime);
    }
  });
  safeAction("previoustrack", prev ? () => navigateToLesson(prev.path) : null);
  safeAction("nexttrack", next ? () => navigateToLesson(next.path) : null);

  let lastPosUpdate = 0;
  const updatePos = () => {
    const now = Date.now();
    if (now - lastPosUpdate < 900) return;
    lastPosUpdate = now;
    if (typeof ms.setPositionState === "function" && Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
      try {
        ms.setPositionState({
          duration: videoEl.duration,
          playbackRate: videoEl.playbackRate || 1,
          position: Math.min(videoEl.duration, Math.max(0, videoEl.currentTime || 0)),
        });
      } catch {}
    }
  };
  videoEl.addEventListener("timeupdate", updatePos);
  videoEl.addEventListener("seeked", updatePos);
  videoEl.addEventListener("ratechange", updatePos);
}

function renderPlayerAndLesson() {
  cancelAutoAdvance();
  const wrap = document.getElementById("player-wrap");
  const header = document.getElementById("lesson-header");
  const materialsSlot = document.getElementById("materials-slot");
  const video = state.currentVideoNode;

  if (!video) {
    wrap.innerHTML = `<div class="player-placeholder">Este curso ainda não possui vídeos.</div>`;
    header.innerHTML = "";
    materialsSlot.innerHTML = "";
    return;
  }

  const idx = state.flatVideos.indexOf(video);
  const prev = state.flatVideos[idx - 1];
  const next = state.flatVideos[idx + 1];
  // Obs.: não há player anterior a limpar aqui — renderCourse() já substituiu
  // o DOM (app.innerHTML) e route() salvou a posição + liberou o source antes
  // do re-render; ensureAudioGraph() recria o source para o novo elemento.

  const speedOptions = PLAYER_SPEEDS
    .map(
      (r) =>
        `<button type="button" class="pc-speed-item" data-rate="${r}">${r}×</button>`,
    )
    .join("");

  wrap.innerHTML = `
    <video id="video-el" playsinline preload="auto" src="${mediaUrl(video.path, video.libId)}"></video>
    <div class="subtitle-overlay" id="subtitle-overlay" hidden>
      <span class="subtitle-overlay-text">
        <span class="subtitle-grip" aria-hidden="true"></span>
        <span class="subtitle-overlay-inner"></span>
      </span>
    </div>
    <div class="player-preparing" id="player-preparing" hidden>
      <span class="pc-preparing-spinner"></span>
      <span>Preparando compatibilidade...</span>
    </div>
    <div class="player-substatus" id="player-substatus" hidden>
      <span class="pc-preparing-spinner"></span>
      <span id="player-substatus-text">Gerando legenda…</span>
    </div>
    <div class="player-status" id="player-status"></div>
    <div class="player-progress-warning" id="progress-save-warning" hidden>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-1px;margin-right:4px;"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
      <span>Falha ao salvar progresso</span>
    </div>
    <div class="player-auto-advance" id="player-auto-advance" hidden role="region" aria-label="Próxima aula">
      <div class="paa-card">
        <div class="paa-info">
          <span class="paa-label">Próxima aula em <strong id="paa-countdown">8</strong>s</span>
          <span class="paa-title" id="paa-next-title"></span>
        </div>
        <div class="paa-actions">
          <button type="button" class="paa-btn paa-cancel" id="paa-cancel-btn">Cancelar</button>
          <button type="button" class="paa-btn paa-now" id="paa-now-btn">Assistir agora</button>
        </div>
      </div>
    </div>
    <div class="player-ui" id="player-ui">
      <button class="pc-center hidden" id="pc-play-center" type="button" aria-label="Reproduzir">${ICON_PLAY_CENTER}</button>
      <div class="pc-skip-flash" id="pc-skip-flash" hidden></div>
      <div class="pc-bottom" id="pc-bottom">
        <div class="pc-progress">
          <input type="range" class="pc-seek" id="pc-seek" min="0" max="1000" step="1" value="0"
                 aria-label="Posição do vídeo" aria-valuetext="0:00" />
          <div class="pc-bar pc-bar-buffered" id="pc-buffered"></div>
          <div class="pc-bar pc-bar-played" id="pc-played"></div>
        </div>
        <div class="pc-row">
          <button class="pc-btn pc-play" id="pc-play" type="button" aria-label="Reproduzir">${ICON_PLAY}</button>
          <span class="pc-time" id="pc-time">0:00 / 0:00</span>
          <span class="pc-spacer"></span>
          <div class="pc-secondary">
            <div class="pc-group pc-group-vol">
              <button class="pc-btn pc-vol-btn" id="pc-vol-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Volume 100%">
                <span class="pc-vol-icon" id="pc-vol-icon">${ICON_VOLUME_UP}</span>
                <span class="pc-vol-label" id="pc-vol-label" hidden>100%</span>
                <span class="pc-extra-badge" id="pc-extra-badge" hidden></span>
              </button>
              <div class="pc-pop pc-vol-pop" id="pc-vol-pop" hidden>
                <label class="pc-slider-row">
                  <span class="pc-slider-name">Volume</span>
                  <input type="range" class="pc-slider" id="pc-vol" min="0" max="100" step="1" value="100" aria-label="Volume" />
                  <span class="pc-slider-val" id="pc-vol-val">100%</span>
                </label>
                <label class="pc-slider-row">
                  <span class="pc-slider-name">Ganho extra</span>
                  <input type="range" class="pc-slider" id="pc-gain" min="100" max="300" step="5" value="100" aria-label="Ganho extra acima de 100% (até 300%)" />
                  <span class="pc-slider-val" id="pc-gain-val">100%</span>
                </label>
                <p class="pc-vol-warn" id="pc-vol-warn" hidden>Volume acima do normal pode causar distorção.</p>
              </div>
            </div>
            <div class="pc-group pc-group-speed">
              <button class="pc-btn pc-speed-btn" id="pc-speed-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Velocidade de reprodução 1×">1×</button>
              <div class="pc-pop pc-speed-menu" id="pc-speed-menu" hidden>${speedOptions}</div>
            </div>
            <div class="pc-group pc-group-cc">
              <button class="pc-btn pc-cc-btn" id="pc-cc-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Legendas" title="Legendas">
                ${ICON_SUBTITLE}
                <span class="pc-cc-dot" id="pc-cc-dot" hidden></span>
              </button>
              <div class="pc-pop pc-cc-menu" id="pc-cc-menu" hidden>
                <div class="pc-menu-group">
                  <span class="pc-menu-label">Idioma</span>
                  <div class="pc-cc-langs" id="pc-cc-langs"></div>
                </div>
                <div class="pc-menu-group pc-menu-sep"></div>
                <div class="pc-menu-group">
                  <button type="button" class="pc-menu-item pc-cc-action" id="pc-cc-action" data-cc="action" hidden></button>
                  <span class="pc-cc-status" id="pc-cc-status"></span>
                </div>
              </div>
            </div>
            <button class="pc-btn" id="pc-theater-btn" type="button" aria-label="Modo teatro (t)" title="Modo teatro (t)">${ICON_THEATER}</button>
            <button class="pc-btn" id="pc-fullscreen" type="button" aria-label="Tela cheia (f)" title="Tela cheia (f)">${ICON_FULLSCREEN}</button>
            <div class="pc-group pc-group-more">
              <button class="pc-btn pc-more-btn" id="pc-more-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Mais opções" title="Mais opções">${ICON_MORE}</button>
              <div class="pc-pop pc-more-menu" id="pc-more-menu" hidden>
                <button type="button" class="pc-menu-item" data-more="summary" aria-label="Lista de aulas">Lista de aulas</button>
                <button type="button" class="pc-menu-item" data-more="subtitle-style">Configuração de legenda</button>
                <div class="pc-menu-group pc-more-narrow">
                  <span class="pc-menu-label">Velocidade</span>
                  ${speedOptions}
                </div>
                <div class="pc-menu-group pc-more-narrow" id="pc-more-cc-group">
                  <span class="pc-menu-label">Legendas</span>
                  <div class="pc-cc-langs" id="pc-more-cc-langs"></div>
                  <button type="button" class="pc-menu-item pc-cc-action" id="pc-more-cc-action" data-cc="action" hidden></button>
                  <span class="pc-cc-status" id="pc-more-cc-status"></span>
                </div>
                <div class="pc-menu-group pc-more-mobile-only pc-more-sep">
                  <button type="button" class="pc-menu-item pc-menu-item--danger" data-more="clear-progress">Limpar progresso</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>`;

  const p = progFor(video);
  const isDone = !!(p && p.completed);
  const isLessonRev = !!(typeof isLessonReview === "function" && isLessonReview(video.path, video.libId));
  header.innerHTML = `
    <div class="lesson-title-row">
      <div class="lesson-title-block">
        <h2 title="${escapeHtml(lessonTitle(video))}">${escapeHtml(lessonTitle(video))}</h2>
      </div>
      <div class="lesson-title-actions">
        <button
          id="lesson-review-flag-btn"
          class="lesson-title-flag-btn ${isLessonRev ? "is-active" : ""}"
          type="button"
          aria-pressed="${isLessonRev ? "true" : "false"}"
          aria-label="${isLessonRev ? "Remover de Revisar depois" : "Marcar aula para revisar depois"}"
          title="${isLessonRev ? "Remover de Revisar depois" : "Marcar aula para revisar depois"}"
        >
          ${isLessonRev ? PLAYER_ICON_FLAG_FILLED : PLAYER_ICON_FLAG_OUTLINE}
        </button>
        <button id="lesson-sidebar-toggle" class="lesson-sidebar-toggle" type="button" aria-expanded="false" title="Abrir a lista de aulas" aria-label="Abrir a lista de aulas">
          <svg class="sidebar-toggle-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3"/>
            <path d="M15 3v18"/>
            <path d="M7 8h4M7 12h4M7 16h4"/>
          </svg>
          <span class="sidebar-toggle-text">Aulas</span>
          <span class="sidebar-toggle-indicator" aria-hidden="true"></span>
        </button>
      </div>
    </div>
    <div class="player-controls">
      <div class="nav-buttons">
        <button id="prev-btn" class="btn-nav btn-nav-prev" ${prev ? "" : "disabled"} title="Aula anterior" aria-label="Aula anterior">
          <svg class="nav-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
          <span class="nav-text">Anterior</span>
        </button>
        <div class="nav-sep" aria-hidden="true"></div>
        <button id="toggle-lesson-complete-btn" class="btn-nav btn-complete ${isDone ? "is-completed" : ""}" type="button" aria-label="${isDone ? "Desmarcar aula como concluída" : "Marcar aula como concluída"}" title="${isDone ? "Desmarcar aula como concluída" : "Marcar aula como concluída"}">
          <span class="complete-icon" aria-hidden="true">${isDone ? ICON_COMPLETE_CHECK : ICON_COMPLETE_CIRCLE}</span>
          <span class="complete-text">${isDone ? "Concluída" : "Concluir"}</span>
        </button>
        <div class="nav-sep" aria-hidden="true"></div>
        <button id="next-btn" class="btn-nav btn-nav-next" ${next ? "" : "disabled"} title="Próxima aula" aria-label="Próxima aula">
          <span class="nav-text">Próxima</span>
          <svg class="nav-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
      <div class="player-tools">
        <button id="tutor-btn" class="tutor-btn" type="button" title="Tirar dúvidas com o Tutor IA" aria-label="Tirar dúvidas com o Tutor IA">
          <svg class="tutor-sparkle-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 2l2.4 6.8L21 11l-6.6 2.2L12 20l-2.4-6.8L3 11l6.6-2.2z"/>
          </svg>
          <span>Tutor IA</span>
        </button>
      </div>
    </div>
    <div class="subtitle-style-panel" id="subtitle-style-panel" hidden></div>`;

  wireSubtitleStylePanel(wrap);

  const parentFolder = findParentFolder(state.currentCourseNode, video.path);
  const files = parentFolder
    ? parentFolder.children.filter((c) => c.type === "file")
    : [];
  const initialFiles = files.slice(0, 4);
  const extraFiles = files.slice(4);
  materialsSlot.innerHTML = files.length
    ? `
      <div class="materials">
        <h3>Materiais da aula</h3>
        <div class="materials-list">
          ${initialFiles.map((f) => `<a href="${mediaUrl(f.path, f.libId)}" target="_blank" rel="noopener">📎 ${escapeHtml(f.name)}</a>`).join("")}
        </div>
        ${extraFiles.length ? `
          <div class="materials-more" id="materials-more" hidden>
            ${extraFiles.map((f) => `<a href="${mediaUrl(f.path, f.libId)}" target="_blank" rel="noopener">📎 ${escapeHtml(f.name)}</a>`).join("")}
          </div>
          <button type="button" class="materials-toggle-btn" id="materials-toggle-btn" aria-expanded="false">Mostrar mais (+${extraFiles.length})</button>
        ` : ""}
      </div>`
    : "";

  const toggleMatBtn = document.getElementById("materials-toggle-btn");
  const moreMatList = document.getElementById("materials-more");
  if (toggleMatBtn && moreMatList) {
    toggleMatBtn.addEventListener("click", () => {
      const isHidden = moreMatList.hidden;
      moreMatList.hidden = !isHidden;
      toggleMatBtn.textContent = isHidden ? "Mostrar menos" : `Mostrar mais (+${extraFiles.length})`;
      toggleMatBtn.setAttribute("aria-expanded", String(isHidden));
    });
  }

  document
    .getElementById("prev-btn")
    ?.addEventListener("click", (e) => {
      e.currentTarget?.blur?.();
      prev && navigateToLesson(prev.path);
    });
  document
    .getElementById("toggle-lesson-complete-btn")
    ?.addEventListener("click", (e) => {
      e.currentTarget?.blur?.();
      toggleLessonCompleted(video.path);
    });

  document
    .getElementById("next-btn")
    ?.addEventListener("click", (e) => {
      e.currentTarget?.blur?.();
      next && navigateToLesson(next.path);
    });
  document
    .getElementById("tutor-btn")
    ?.addEventListener("click", (e) => {
      e.currentTarget?.blur?.();
      toggleTutorDrawer(video);
    });

  document
    .getElementById("lesson-review-flag-btn")
    ?.addEventListener("click", (e) => {
      e.currentTarget?.blur?.();
      if (typeof toggleLessonReview === "function") {
        const nextRev = toggleLessonReview(video.path, video.libId);
        syncMobileLessonFlagBtn(!!nextRev);
      }
    });

  // Alterna a lista de aulas: drawer no mobile ou painel lateral no desktop.
  // Remove o foco do botão para evitar travar atalhos de teclado como "T".
  const lessonToggleBtn = document.getElementById("lesson-sidebar-toggle");
  lessonToggleBtn?.addEventListener("click", (e) => {
    e.currentTarget?.blur?.();
    if (typeof toggleSummaryPanel === "function") {
      toggleSummaryPanel();
    } else if (typeof toggleDrawer === "function") {
      toggleDrawer();
    }
  });
  lessonToggleBtn?.addEventListener("mouseup", (e) => {
    e.currentTarget?.blur?.();
  });
  document
    .getElementById("sidebar-backdrop")
    ?.addEventListener("click", () => closeMobileDrawer());

  const videoEl = document.getElementById("video-el");
  if (videoEl) {
    applySavedSpeed(videoEl);
    setupVideoTracking(video);
    applyVolumePrefs(videoEl);
    wirePlayerUI(videoEl);
    setupMediaSession(videoEl, video, prev, next);
    setupWakeLock(videoEl);
    // Sincroniza o Tutor IA com a nova aula ativa caso esteja aberto
    if (tutorState.open) {
      tutorState.currentVideo = video;
      updateTutorContextMeta(video, true);
      renderTutorMessages(video);
    }
    // Legendas por IA: NUNCA bloqueia a reprodução. O vídeo toca primeiro;
    // o badge de status é discreto (sem modal). No modo editor, o overlay de
    // preview é de responsabilidade do editor (overlayOwnedByEditor) — o
    // setup só cuida do badge/geração e não sobrescreve a cópia de trabalho.
    setupPlayerSubtitles(videoEl, video, { overlayOwnedByEditor: subtitleEditorMode });
  }

  // Alinha o player abaixo da .topbar sticky, mantendo o sumário nivelado
  // no mesmo topo e a .course-toolbar acessível ao rolar para cima.
  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(() => {
      const topbar = document.querySelector(".topbar");
      const topbarH = topbar ? Math.ceil(topbar.getBoundingClientRect().height) : 0;
      if (topbarH > 0) {
        document.documentElement.style.setProperty("--topbar-h", `${topbarH}px`);
      }
      const wrapEl = document.getElementById("player-wrap");
      if (wrapEl) {
        const gap = window.matchMedia("(max-width: 640px)").matches ? 0 : 12;
        const targetY = Math.max(
          0,
          Math.round(wrapEl.getBoundingClientRect().top + window.scrollY - topbarH - gap),
        );
        window.scrollTo({ top: targetY, behavior: "instant" });
      }
    });
  }
}

function wirePlayerUI(videoEl) {
  const wrap = document.getElementById("player-wrap");
  const playBtn = document.getElementById("pc-play");
  const centerBtn = document.getElementById("pc-play-center");
  const seek = document.getElementById("pc-seek");
  const playedEl = document.getElementById("pc-played");
  const bufferedEl = document.getElementById("pc-buffered");
  const timeEl = document.getElementById("pc-time");
  const volBtn = document.getElementById("pc-vol-btn");
  const volPop = document.getElementById("pc-vol-pop");
  const volRange = document.getElementById("pc-vol");
  const gainRange = document.getElementById("pc-gain");
  const volVal = document.getElementById("pc-vol-val");
  const gainVal = document.getElementById("pc-gain-val");
  const volWarn = document.getElementById("pc-vol-warn");
  const speedBtn = document.getElementById("pc-speed-btn");
  const speedMenu = document.getElementById("pc-speed-menu");
  const theaterBtn = document.getElementById("pc-theater-btn");
  const fullscreenBtn = document.getElementById("pc-fullscreen");
  const ccBtn = document.getElementById("pc-cc-btn");
  const ccMenu = document.getElementById("pc-cc-menu");
  const moreBtn = document.getElementById("pc-more-btn");
  const moreMenu = document.getElementById("pc-more-menu");
  if (!videoEl || !wrap) return;

  const fmtClock = (s) => {
    const total = Math.max(0, Math.floor(Number.isFinite(s) ? s : 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const sec = total % 60;
    if (h > 0)
      return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    return `${m}:${String(sec).padStart(2, "0")}`;
  };

  const closePopovers = () => {
    [volPop, speedMenu, ccMenu, moreMenu].forEach((pop) => {
      if (pop) {
        pop.style.right = "";
        pop.style.maxHeight = "";
        pop.style.overflowY = "";
      }
    });
    if (volPop) volPop.hidden = true;
    if (speedMenu) speedMenu.hidden = true;
    if (ccMenu) ccMenu.hidden = true;
    if (moreMenu) moreMenu.hidden = true;
    if (volBtn) volBtn.setAttribute("aria-expanded", "false");
    if (speedBtn) speedBtn.setAttribute("aria-expanded", "false");
    if (ccBtn) ccBtn.setAttribute("aria-expanded", "false");
    if (moreBtn) moreBtn.setAttribute("aria-expanded", "false");
  };

  const setSliderFill = (el, val, min, max) => {
    if (!el) return;
    const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    el.style.setProperty("--fill", `${pct}%`);
  };

  const updateSeekUI = () => {
    const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
    const cur = Number.isFinite(videoEl.currentTime) ? videoEl.currentTime : 0;
    if (seek) {
      if (dur > 0) {
        seek.value = String(Math.round((cur / dur) * 1000));
        seek.setAttribute("aria-valuetext", fmtClock(cur));
      } else {
        seek.value = "0";
        seek.setAttribute("aria-valuetext", "0:00");
      }
    }
    if (playedEl)
      playedEl.style.width =
        dur > 0 ? `${Math.min(100, (cur / dur) * 100)}%` : "0%";
    if (timeEl) timeEl.textContent = `${fmtClock(cur)} / ${fmtClock(dur)}`;
  };

  const updateBuffered = () => {
    if (!bufferedEl) return;
    let pct = 0;
    if (videoEl.buffered && videoEl.buffered.length) {
      const dur = videoEl.duration;
      if (dur > 0) {
        pct = Math.min(
          100,
          (videoEl.buffered.end(videoEl.buffered.length - 1) / dur) * 100,
        );
      }
    }
    bufferedEl.style.width = `${pct}%`;
  };

  const updatePlayIcons = () => {
    if (!playBtn || !centerBtn) return;
    const paused = videoEl.paused;
    const label = paused ? "Reproduzir" : "Pausar";
    playBtn.innerHTML = paused ? ICON_PLAY : ICON_PAUSE;
    playBtn.setAttribute("aria-label", label);
    centerBtn.setAttribute("aria-label", label);
    // Pausado: botão central sempre com ícone de play. Tocando: no mobile o
    // centro vira o único controle de play/pause (fade out suave junto com pc-idle);
    // no desktop o botão central oculta e #pc-play permanece na barra.
    if (paused) {
      centerBtn.innerHTML = ICON_PLAY_CENTER;
      centerBtn.classList.remove("hidden");
      showControls();
    } else if (window.matchMedia("(max-width: 640px)").matches) {
      centerBtn.innerHTML = ICON_PAUSE_CENTER;
      centerBtn.classList.remove("hidden");
    } else {
      centerBtn.classList.add("hidden");
    }
  };

  // --- autohide (desktop e mobile durante a reprodução; nunca com popover
  // aberto nem pausado) ---
  let hideTimer = null;
  const isPopoverOpen = () => {
    const ssp = document.getElementById("subtitle-style-panel");
    return (
      (volPop && !volPop.hidden) ||
      (speedMenu && !speedMenu.hidden) ||
      (ccMenu && !ccMenu.hidden) ||
      (moreMenu && !moreMenu.hidden) ||
      wrap.querySelector(".pc-sheet[open]") ||
      (ssp && !ssp.hidden)
    );
  };
  const showControls = () => {
    wrap.classList.remove("pc-idle");
    document.body.classList.remove("player-idle");
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = null;
  };
  const hideControlsNow = () => {
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = null;
    if (!videoEl.paused && !isPopoverOpen()) {
      wrap.classList.add("pc-idle");
      document.body.classList.add("player-idle");
    }
  };
  const scheduleHide = () => {
    if (videoEl.paused || isPopoverOpen()) return;
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!videoEl.paused && !isPopoverOpen()) {
        wrap.classList.add("pc-idle");
        document.body.classList.add("player-idle");
      }
    }, 2500);
  };
  // Interação (mouse, toque, foco) mostra a barra E reinicia o timer de
  // ocultação — depois que o usuário para, a barra volta a sumir no idle.
  const wakeControls = () => {
    showControls();
    scheduleHide();
  };
  wrap.addEventListener("mousemove", wakeControls);
  // Toque: touchstart dentro de .player-ui acorda; no vídeo vazio deixamos o
  // pointerup decidir se alterna (mostrar/ocultar) os controles no tap simples.
  // touchmove mantém aceso durante o arraste (ex.: seek).
  wrap.addEventListener("touchstart", (e) => {
    if (e.target.closest(".player-ui")) wakeControls();
  }, { passive: true });
  wrap.addEventListener("touchmove", wakeControls, { passive: true });
  wrap.addEventListener("touchend", (e) => {
    if (e.target.closest(".player-ui")) scheduleHide();
  }, { passive: true });
  wrap.addEventListener("mouseleave", scheduleHide);
  wrap.addEventListener("focusin", wakeControls);
  // --- fim autohide ---

  const refreshWarn = () => {
    if (!volWarn) return;
    const prefs = getVolumePrefs();
    const gainFactor = WEB_AUDIO_OK ? prefs.gain / 100 : 1;
    volWarn.hidden = videoEl.volume * gainFactor <= 1;
  };

  const applyVolumeFromPrefs = () => {
    const prefs = getVolumePrefs();
    if (volRange) {
      volRange.value = String(prefs.volume);
      setSliderFill(volRange, prefs.volume, 0, 100);
    }
    if (gainRange) {
      gainRange.value = String(prefs.gain);
      setSliderFill(gainRange, prefs.gain, 100, 300);
    }
    if (volVal) volVal.textContent = `${prefs.volume}%`;
    if (gainVal) gainVal.textContent = `${prefs.gain}%`;
    updateVolumeUI(videoEl);
    refreshWarn();
  };

  // --- eventos ---
  if (playBtn) playBtn.addEventListener("click", () => togglePlay(videoEl));
  if (centerBtn) centerBtn.addEventListener("click", () => togglePlay(videoEl));
  // Toques no vídeo (touch): tap NUNCA alterna play/pause — só mostra os
  // controles. TOQUE DUPLO nas laterais avança/volta 10s (mesmo passo dos
  // atalhos j/l); duplo no centro só mantém a barra visível. O play/pause no
  // touch acontece SÓ nos botões (pc-play / pc-center). Clique com mouse
  // mantém o toggle clássico.
  const TAP_SLOP_PX = 12;
  const TAP_MAX_MS = 500;
  const DOUBLE_TAP_MS = 350;
  const SIDE_ZONE = 0.35;
  const TOUCH_SEEK_SECONDS = 10;
  let touchTapAt = 0;
  let touchStartedIdle = false;
  let tapTrack = null;
  let lastSideTap = null;
  let skipFlashTimer = null;
  const skipFlashEl = document.getElementById("pc-skip-flash");
  const showSkipFlash = (dir) => {
    if (!skipFlashEl) return;
    skipFlashEl.textContent = dir < 0 ? "−10 s" : "+10 s";
    skipFlashEl.dataset.side = dir < 0 ? "left" : "right";
    skipFlashEl.hidden = false;
    skipFlashEl.classList.remove("show");
    void skipFlashEl.offsetWidth;
    skipFlashEl.classList.add("show");
    if (skipFlashTimer) clearTimeout(skipFlashTimer);
    skipFlashTimer = setTimeout(() => {
      skipFlashEl.hidden = true;
    }, 700);
  };
  const seekTouch = (dir) => {
    if (dir < 0) {
      videoEl.currentTime = Math.max(0, videoEl.currentTime - TOUCH_SEEK_SECONDS);
    } else {
      const maxTime = Number.isFinite(videoEl.duration)
        ? videoEl.duration
        : videoEl.currentTime + TOUCH_SEEK_SECONDS;
      videoEl.currentTime = Math.min(maxTime, videoEl.currentTime + TOUCH_SEEK_SECONDS);
    }
    showSkipFlash(dir);
  };
  // --- toque LONGO (hold): 2× temporário; soltar volta à velocidade anterior.
  // Vale só com o vídeo tocando e fora de botões/menus, legenda arrastável e
  // overlay de erro. Não persiste preferência (só o menu de velocidade salva).
  const HOLD_MS = 400;
  const HOLD_SLOP_PX = 12;
  let holdTimer = null;
  let holdPointerId = null;
  let holdPrevRate = null;
  const holdEligible = (target) =>
    !target.closest(".player-ui") &&
    !target.closest(".subtitle-overlay-text") &&
    !target.closest(".player-status");
  const cancelHold = () => {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
    holdPointerId = null;
  };
  const endHoldSpeed = () => {
    cancelHold();
    if (holdPrevRate === null) return;
    videoEl.playbackRate = holdPrevRate;
    updateSpeedLabel(videoEl);
    holdPrevRate = null;
    if (skipFlashEl) {
      skipFlashEl.classList.remove("held");
      skipFlashEl.hidden = true;
    }
    wakeControls();
  };
  const engageHoldSpeed = () => {
    holdTimer = null;
    if (videoEl.paused || holdPrevRate !== null) return;
    holdPrevRate = videoEl.playbackRate || 1;
    videoEl.playbackRate = 2;
    updateSpeedLabel(videoEl);
    if (skipFlashEl) {
      if (skipFlashTimer) clearTimeout(skipFlashTimer);
      skipFlashEl.textContent = "2×";
      skipFlashEl.dataset.side = "center";
      skipFlashEl.hidden = false;
      skipFlashEl.classList.remove("show");
      skipFlashEl.classList.add("held");
    }
    wakeControls();
  };
  wrap.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || !e.isPrimary) return;
    touchStartedIdle = wrap.classList.contains("pc-idle");
    tapTrack = { x: e.clientX, y: e.clientY, t: Date.now() };
    // Toque LONGO: segurando no vídeo (fora de botões/legenda/erro) com o
    // vídeo tocando, arma o 2× temporário — soltar volta à velocidade
    // anterior. Não perturba um hold já engatado (multitoque).
    if (!videoEl.paused && holdPrevRate === null && holdEligible(e.target)) {
      cancelHold();
      holdPointerId = e.pointerId;
      holdTimer = setTimeout(engageHoldSpeed, HOLD_MS);
    }
  }, { passive: true });
  wrap.addEventListener("pointercancel", () => {
    tapTrack = null;
    endHoldSpeed();
  });
  // Rolagem/arraste antes de engatar cancela o hold (depois de engatado, só
  // soltar restaura — o gesto já virou 2×).
  wrap.addEventListener("pointermove", (e) => {
    if (holdPointerId === null || e.pointerId !== holdPointerId) return;
    if (holdPrevRate !== null || !tapTrack) return;
    const moved = Math.hypot(e.clientX - tapTrack.x, e.clientY - tapTrack.y);
    if (moved > HOLD_SLOP_PX) cancelHold();
  }, { passive: true });
  wrap.addEventListener("pointerup", (e) => {
    if (e.pointerType !== "touch" || !e.isPrimary) return;
    // Soltura do dedo do hold: restaura a velocidade (sem tap/seek/toggle).
    if (holdPointerId !== null && e.pointerId === holdPointerId) {
      const wasHeld = holdPrevRate !== null;
      endHoldSpeed();
      if (wasHeld) {
        touchTapAt = Date.now(); // suprime o click sintético
        return;
      }
      // Solto antes de engatar: segue o fluxo normal de tap abaixo.
    }
    const tr = tapTrack;
    tapTrack = null;
    if (!tr) return;
    if (e.target.closest(".player-ui")) return; // botões/menus: fluxo próprio
    if (e.target.closest(".subtitle-overlay-text")) {
      wakeControls(); // legenda arrastável: tap só acorda, sem seek
      return;
    }
    if (e.target.closest(".player-status")) return; // overlay de erro: fluxo próprio
    const moved = Math.hypot(e.clientX - tr.x, e.clientY - tr.y);
    if (moved > TAP_SLOP_PX || Date.now() - tr.t > TAP_MAX_MS) return; // arraste/scroll
    touchTapAt = Date.now();
    const r = wrap.getBoundingClientRect();
    const fx = r.width > 0 ? (e.clientX - r.left) / r.width : 0.5;
    const zone = fx < SIDE_ZONE ? -1 : fx > 1 - SIDE_ZONE ? 1 : 0;
    // Toque duplo no MESMO lado dentro da janela = seek; qualquer outro caso
    // (simples, centro, lados alternados) só mostra os controles.
    const now = Date.now();
    if (
      zone !== 0 &&
      lastSideTap &&
      lastSideTap.zone === zone &&
      now - lastSideTap.t < DOUBLE_TAP_MS
    ) {
      lastSideTap = null;
      seekTouch(zone);
      wakeControls();
    } else {
      lastSideTap = zone !== 0 ? { zone, t: now } : null;
      // Tap simples no vídeo tocando alterna o overlay (estilo YouTube Mobile):
      // se os controles já estavam visíveis, oculta suavemente; se ocultos, exibe.
      if (!touchStartedIdle && !videoEl.paused && !isPopoverOpen()) {
        hideControlsNow();
      } else {
        wakeControls();
        if (!videoEl.paused && centerBtn) {
          centerBtn.innerHTML = ICON_PAUSE_CENTER;
          centerBtn.classList.remove("hidden");
          centerBtn.setAttribute("aria-label", "Pausar");
        }
      }
    }
  });
  // Pressão longa no touch abre o menu nativo do navegador sobre o <video>
  // (copiar link/compartilhar/salvar) — o player tem gestos próprios (tap,
  // duplo-tap, hold 2×), então o menu nativo é suprimido aqui (vale também
  // para o botão direito no desktop sobre o player).
  wrap.addEventListener("contextmenu", (e) => e.preventDefault());
  // Clique em área vazia do vídeo com MOUSE alterna play/pause. Toques touch
  // caem aqui como click sintético: já tratados acima, sem toggle.
  wrap.addEventListener("click", (e) => {
    // Soltar a legenda arrastada dispara um `click` sintético que não pode
    // virar play/pause (o arraste é uma ação do usuário sobre a legenda).
    if (subtitleDragSuppressClick) {
      subtitleDragSuppressClick = false;
      return;
    }
    if (e.target.closest(".player-ui")) return;
    if (Date.now() - touchTapAt < 600) return;
    togglePlay(videoEl);
  });

  if (seek) {
    seek.addEventListener("input", () => {
      const dur = videoEl.duration;
      if (Number.isFinite(dur) && dur > 0) {
        videoEl.currentTime = (seek.valueAsNumber / 1000) * dur;
      }
      seek.setAttribute("aria-valuetext", fmtClock(videoEl.currentTime));
    });
  }

  if (volBtn) {
    volBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = volPop.hidden;
      closePopovers();
      volPop.hidden = !willOpen;
      volBtn.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) {
        constrainPopover(volPop);
        volRange?.focus();
      }
    });
  }
  if (volRange) {
    volRange.addEventListener("input", () => {
      // Arrastar o volume desfaz o mute (padrão de players de mídia) e
      // sincroniza o estado persistido de mudo.
      if (videoEl.muted) {
        videoEl.muted = false;
        setMutedPref(false);
      }
      videoEl.volume = volRange.valueAsNumber / 100;
      if (volVal) volVal.textContent = `${volRange.value}%`;
      setSliderFill(volRange, volRange.valueAsNumber, 0, 100);
      setVolumePrefs(volRange.valueAsNumber, getVolumePrefs().gain);
      updateVolumeUI(videoEl);
      refreshWarn();
    });
  }
  if (gainRange) {
    gainRange.addEventListener("input", () => {
      const gain = gainRange.valueAsNumber;
      if (gainVal) gainVal.textContent = `${gain}%`;
      setSliderFill(gainRange, gain, 100, 300);
      setVolumePrefs(getVolumePrefs().volume, gain);
      ensureAudioGraph(videoEl);
      if (gainNode) gainNode.gain.value = gain / 100;
      updateVolumeUI(videoEl);
      refreshWarn();
    });
  }
  // Garante que qualquer reprodução inicialize o grafo e retome o áudio
  videoEl.addEventListener("play", () => {
    ensureAudioGraph(videoEl);
    resumeAudio();
  });
  videoEl.addEventListener("pause", () => {
    showControls();
  });

  if (speedBtn && speedMenu) {
    speedBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = speedMenu.hidden;
      closePopovers();
      speedMenu.hidden = !willOpen;
      speedBtn.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) constrainPopover(speedMenu);
    });
  }
  if (ccBtn && ccMenu) {
    ccBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = ccMenu.hidden;
      closePopovers();
      ccMenu.hidden = !willOpen;
      ccBtn.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) constrainPopover(ccMenu);
    });
  }
  if (moreBtn && moreMenu) {
    moreBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = moreMenu.hidden;
      closePopovers();
      if (typeof subtitleStyleClose === "function") subtitleStyleClose();
      if (window.matchMedia("(width < 640px)").matches) {
        openPlayerSheet(moreBtn, videoEl);
        return;
      }
      moreMenu.hidden = !willOpen;
      moreBtn.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) constrainPopover(moreMenu);
    });
  }
  // Velocidade: um único binding para os itens dos dois menus (barra + ⋮),
  // assim o .pc-speed-item do menu ⋮ não fica órfão de handler.
  wrap.querySelectorAll(".pc-speed-item").forEach((item) => {
    item.addEventListener("click", () => {
      const rate = parseFloat(item.dataset.rate);
      videoEl.playbackRate = rate;
      localStorage.setItem("course-player-speed", String(rate));
      updateSpeedLabel(videoEl);
      closePopovers();
    });
  });
  if (theaterBtn) {
    theaterBtn.addEventListener("click", () => toggleTheaterMode());
  }
  if (fullscreenBtn) {
    fullscreenBtn.addEventListener("click", () =>
      togglePlayerFullscreen(videoEl),
    );
  }
  // Delegation do player: ações avançadas (⋮) e do menu CC. Alternar teatro/
  // sumário não re-renderiza o player (o vídeo segue tocando sem reiniciar).
  wrap.addEventListener("click", (e) => {
    const more = e.target.closest("[data-more]");
    if (more) {
      e.stopPropagation();
      if (more.dataset.more === "theater") toggleTheaterMode();
      else if (more.dataset.more === "summary") toggleSummaryPanel();
      else if (more.dataset.more === "subtitle-style") toggleSubtitleStylePanel();
      else if (more.dataset.more === "clear-progress" && typeof confirmClearCurrentCourseProgress === "function") {
        confirmClearCurrentCourseProgress();
      }
      closePopovers();
      return;
    }
    if (e.target.closest(".pc-cc-target-wrap") || e.target.closest(".pc-cc-target-select")) {
      e.stopPropagation();
      return;
    }
    const cc = e.target.closest("[data-cc]");
    if (!cc) return;
    e.stopPropagation();
    const inSheet = cc.closest(".pc-sheet");
    if (cc.dataset.cc === "action") {
      requestSubtitleGenerate();
    } else if (cc.dataset.cc === "off") {
      setSubtitleEnabled(false);
    } else if (cc.dataset.cc === "lang-source") {
      if (typeof selectSubtitleOriginal === "function") {
        selectSubtitleOriginal();
      } else {
        setSubtitleEnabled(true);
      }
    } else if (cc.dataset.cc === "lang-translated") {
      if (typeof selectSubtitleTranslation === "function") {
        selectSubtitleTranslation();
      }
    }
    if (!inSheet) closePopovers();
  });

  wrap.addEventListener("change", (e) => {
    const targetSelect = e.target.closest(".pc-cc-target-select");
    if (targetSelect && typeof onSubtitleTargetLangChange === "function") {
      onSubtitleTargetLangChange(targetSelect.value);
    }
  });

  // Obs.: timeupdate NÃO rearma o timer de ocultação — se rearmasse a cada
  // tick (~250ms), a barra nunca chegaria a sumir durante a reprodução. O
  // timer só é rearmado por interação do usuário (wakeControls) e no `playing`.
  videoEl.addEventListener("timeupdate", updateSeekUI);
  videoEl.addEventListener("durationchange", updateSeekUI);
  videoEl.addEventListener("loadedmetadata", updateSeekUI);
  videoEl.addEventListener("progress", updateBuffered);
  videoEl.addEventListener("playing", () => {
    updatePlayIcons();
    scheduleHide();
  });
  videoEl.addEventListener("pause", updatePlayIcons);
  videoEl.addEventListener("volumechange", () => updateVolumeUI(videoEl));

  applyVolumeFromPrefs();
  updateSeekUI();
  updatePlayIcons();
  updateSpeedLabel(videoEl);
  // Estado inicial dos botões de teatro/sumário e das classes do layout.
  applyViewModeToDOM();
}

// Legendas e Overlay movidos para public/js/subtitles.js

function navigateToLesson(lessonPath) {
  cancelAutoAdvance();
  const video = state.flatVideos.find((v) => v.path === lessonPath);
  if (!video) return;
  location.hash = courseHref(state.currentCourseNode, lessonPath);
}

function changePlaybackSpeed(videoEl, delta) {
  const steps = PLAYER_SPEEDS;
  const current = videoEl.playbackRate || 1;
  let idx = steps.findIndex((v) => Math.abs(v - current) < 0.01);
  if (idx === -1) {
    idx = steps.reduce(
      (best, value, i) =>
        Math.abs(value - current) < Math.abs(steps[best] - current) ? i : best,
      0,
    );
  }
  const nextIdx = Math.max(0, Math.min(steps.length - 1, idx + delta));
  const nextRate = steps[nextIdx];
  videoEl.playbackRate = nextRate;
  localStorage.setItem("course-player-speed", String(nextRate));
  updateSpeedLabel(videoEl);
}

async function lockFullscreenLandscape(videoEl) {
  if (typeof screen === "undefined" || !screen || !screen.orientation || typeof screen.orientation.lock !== "function") {
    return;
  }
  const isTouch =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;
  if (!isTouch) return;
  const isPortraitVideo =
    videoEl && videoEl.videoWidth > 0 && videoEl.videoHeight > videoEl.videoWidth;
  if (isPortraitVideo) return;
  try {
    await screen.orientation.lock("landscape");
  } catch {}
}

function unlockFullscreenOrientation() {
  if (typeof screen === "undefined" || !screen || !screen.orientation || typeof screen.orientation.unlock !== "function") {
    return;
  }
  try {
    screen.orientation.unlock();
  } catch {}
}

async function togglePlayerFullscreen(videoEl) {
  const playerWrap = document.getElementById("player-wrap");
  const fullscreenEl = document.fullscreenElement;
  if (fullscreenEl) {
    try {
      await document.exitFullscreen();
    } catch (err) {
      console.warn("[PLAYER] Falha ao sair da tela cheia:", err);
    } finally {
      unlockFullscreenOrientation();
    }
    return;
  }

  if (playerWrap && playerWrap.requestFullscreen) {
    try {
      await playerWrap.requestFullscreen();
      await lockFullscreenLandscape(videoEl);
      return;
    } catch (err) {
      // Não retorna: cai para os fallbacks abaixo (antes o erro era engolido
      // pelo .catch vazio e o botão parecia não fazer nada, ex. permissão
      // "fullscreen" negada no Electron).
      console.warn("[PLAYER] Falha na tela cheia do player, tentando fallback:", err);
    }
  }

  // iOS < 16.4 não tem Element.requestFullscreen; o único caminho é o
  // fullscreen nativo do <video> (webkitEnterFullscreen), que degrada para os
  // controles nativos (sem overlay/legenda) — melhor do que o botão não fazer
  // nada. Navegadores modernos nunca chegam aqui.
  if (videoEl && videoEl.webkitEnterFullscreen) {
    try {
      videoEl.webkitEnterFullscreen();
    } catch {}
    return;
  }

  if (videoEl && videoEl.requestFullscreen) {
    try {
      await videoEl.requestFullscreen();
      await lockFullscreenLandscape(videoEl);
    } catch (err) {
      console.warn("[PLAYER] Tela cheia indisponível:", err);
    }
  }
}

// ---------- Avanço Automático de Aula ----------
let autoAdvanceTimer = null;
let autoAdvanceCountdown = 8;
let autoAdvanceTarget = null;

function isAutoplayEnabled() {
  return localStorage.getItem("course-player-autoplay") !== "0";
}

function cancelAutoAdvance() {
  if (autoAdvanceTimer) {
    clearInterval(autoAdvanceTimer);
    autoAdvanceTimer = null;
  }
  autoAdvanceTarget = null;
  const el = document.getElementById("player-auto-advance");
  if (el) {
    el.hidden = true;
    el.setAttribute("hidden", "");
  }
}

function startAutoAdvance(nextVideo) {
  cancelAutoAdvance();
  if (!nextVideo || !isAutoplayEnabled()) return;

  autoAdvanceTarget = nextVideo;
  autoAdvanceCountdown = 8;

  const el = document.getElementById("player-auto-advance");
  const countEl = document.getElementById("paa-countdown");
  const titleEl = document.getElementById("paa-next-title");
  if (!el || !countEl) return;

  if (titleEl) {
    const nextName = typeof lessonTitle === "function" ? lessonTitle(nextVideo) : (nextVideo.title || nextVideo.name || "Próxima aula");
    titleEl.textContent = nextName;
    titleEl.title = nextName;
  }
  countEl.textContent = String(autoAdvanceCountdown);
  el.hidden = false;
  el.removeAttribute("hidden");

  const cancelBtn = document.getElementById("paa-cancel-btn");
  const nowBtn = document.getElementById("paa-now-btn");
  if (cancelBtn) {
    cancelBtn.onclick = (e) => {
      e.stopPropagation();
      cancelAutoAdvance();
    };
  }
  if (nowBtn) {
    nowBtn.onclick = (e) => {
      e.stopPropagation();
      const target = autoAdvanceTarget;
      cancelAutoAdvance();
      if (target && typeof navigateToLesson === "function") {
        navigateToLesson(target.path);
      }
    };
  }

  autoAdvanceTimer = setInterval(() => {
    autoAdvanceCountdown--;
    if (countEl) countEl.textContent = String(autoAdvanceCountdown);
    if (autoAdvanceCountdown <= 0) {
      const target = autoAdvanceTarget;
      cancelAutoAdvance();
      if (target && typeof navigateToLesson === "function") {
        navigateToLesson(target.path);
      }
    }
  }, 1000);
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && autoAdvanceTimer) {
    cancelAutoAdvance();
  }
});

// Re-posiciona e restringe popovers abertos (volume, velocidade, CC, mais opções)
// ao alterar zoom do navegador ou redimensionar a janela.
window.addEventListener("resize", () => {
  const sheet = document.querySelector(".pc-sheet[open]");
  if (sheet) {
    if (window.innerWidth >= 640) sheet.querySelector(".pc-close").click();
    else fitPlayerSheet(sheet, document.getElementById("video-el"));
  }
  const popovers = [
    document.getElementById("pc-vol-popover"),
    document.getElementById("pc-speed-menu"),
    document.getElementById("pc-cc-menu"),
    document.getElementById("pc-more-menu"),
  ];
  for (const pop of popovers) {
    if (pop && !pop.hidden) {
      constrainPopover(pop);
    }
  }
});

window.syncMobileLessonFlagBtn = syncMobileLessonFlagBtn;
window.setupMediaSession = setupMediaSession;
window.setupWakeLock = setupWakeLock;
window.constrainPopover = constrainPopover;
window.prepareTranscoded = prepareTranscoded;
window.applyVolumePrefs = applyVolumePrefs;
window.setupVideoTracking = setupVideoTracking;
window.navigateToLesson = navigateToLesson;
window.changePlaybackSpeed = changePlaybackSpeed;
window.lockFullscreenLandscape = lockFullscreenLandscape;
window.unlockFullscreenOrientation = unlockFullscreenOrientation;
window.togglePlayerFullscreen = togglePlayerFullscreen;
window.retryOriginal = retryOriginal;
window.isAutoplayEnabled = isAutoplayEnabled;
window.cancelAutoAdvance = cancelAutoAdvance;
window.startAutoAdvance = startAutoAdvance;
