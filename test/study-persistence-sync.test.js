const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const vm = require("node:vm");
const express = require("express");

const ROOT = path.resolve(__dirname, "..");

test("GET/PUT /api/study-marks persists favorites and reviewLessons atomically in LP_DATA_DIR", async () => {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), "lp-study-marks-"));
  const hadData = Object.prototype.hasOwnProperty.call(process.env, "LP_DATA_DIR");
  const prevData = process.env.LP_DATA_DIR;
  process.env.LP_DATA_DIR = dir;

  const statePath = require.resolve("../server/state");
  const routesPath = require.resolve("../server/progress/routes");
  const prevState = require.cache[statePath];
  const prevRoutes = require.cache[routesPath];
  delete require.cache[statePath];
  delete require.cache[routesPath];

  let server;
  try {
    const { registerProgressRoutes } = require("../server/progress/routes");
    const app = express();
    app.use(express.json());
    registerProgressRoutes(app);
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const base = `http://127.0.0.1:${server.address().port}`;

    const initial = await (await fetch(`${base}/api/study-marks`)).json();
    assert.deepEqual(initial, { favorites: [], reviewLessons: [] });

    const bad = await fetch(`${base}/api/study-marks`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favorites: "not-an-array" }),
    });
    assert.equal(bad.status, 400);

    const saved = await (
      await fetch(`${base}/api/study-marks`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          favorites: ["default\0Curso A", "default\0Curso A", "", 42],
          reviewLessons: ["default\0Curso A/01.mp4"],
        }),
      })
    ).json();
    assert.equal(saved.ok, true);
    assert.deepEqual(saved.favorites, ["default\0Curso A"]);
    assert.deepEqual(saved.reviewLessons, ["default\0Curso A/01.mp4"]);

    const reloaded = await (await fetch(`${base}/api/study-marks`)).json();
    assert.deepEqual(reloaded, {
      favorites: ["default\0Curso A"],
      reviewLessons: ["default\0Curso A/01.mp4"],
    });
  } finally {
    if (server) await new Promise((r) => server.close(r));
    if (hadData) process.env.LP_DATA_DIR = prevData;
    else delete process.env.LP_DATA_DIR;
    if (prevState) require.cache[statePath] = prevState;
    else delete require.cache[statePath];
    if (prevRoutes) require.cache[routesPath] = prevRoutes;
    else delete require.cache[routesPath];
    await fsp.rm(dir, { recursive: true, force: true });
  }
});

test("Tutor Chat, Quiz and Flashcards persist and hydrate via localStorage", () => {
  const src = fs.readFileSync(path.join(ROOT, "public", "js", "tutor.js"), "utf8");
  const m = src.match(/const TUTOR_CHAT_CACHE_KEY[\s\S]*?function getTutorFlashcardsState[\s\S]*?\r?\n\}\r?\n/);
  assert.ok(m, "helpers de cache local do Tutor devem existir");

  const mem = new Map();
  const storage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
  const ctx = {
    localStorage: storage,
    tutorState: {
      historyByPath: new Map(),
      quizByPath: new Map(),
      flashcardsByPath: new Map(),
    },
  };
  vm.runInNewContext(
    m[0] + "\nthis.api = { persistTutorHistory, persistTutorQuiz, persistTutorFlashcards, getTutorHistory, getTutorQuizState, getTutorFlashcardsState };",
    ctx
  );

  // Chat
  ctx.tutorState.historyByPath.set("C/1.mp4", [
    { role: "user", content: "Oi" },
    { role: "assistant", content: "Olá!" },
  ]);
  ctx.api.persistTutorHistory("C/1.mp4");
  ctx.tutorState.historyByPath.clear();
  assert.equal(ctx.api.getTutorHistory("C/1.mp4").length, 2);

  // Quiz
  ctx.tutorState.quizByPath.set("C/1.mp4", {
    quiz: { questions: [{ id: "q1", question: "Q?", options: ["A", "B"], correctIndex: 0 }] },
    currentIndex: 0,
    answers: new Map([["q1", 0]]),
    finished: true,
  });
  ctx.api.persistTutorQuiz("C/1.mp4");
  ctx.tutorState.quizByPath.clear();
  const qHydrated = ctx.api.getTutorQuizState("C/1.mp4");
  assert.equal(qHydrated.finished, true);
  assert.equal(qHydrated.answers.get("q1"), 0);

  // Flashcards
  ctx.tutorState.flashcardsByPath.set("C/1.mp4", {
    flashcards: { cards: [{ id: "c1", front: "F", back: "B" }] },
    currentIndex: 0,
    flipped: true,
    mastery: new Map([["c1", "easy"]]),
  });
  ctx.api.persistTutorFlashcards("C/1.mp4");
  ctx.tutorState.flashcardsByPath.clear();
  const fcHydrated = ctx.api.getTutorFlashcardsState("C/1.mp4");
  assert.equal(fcHydrated.flipped, true);
  assert.equal(fcHydrated.mastery.get("c1"), "easy");
});

test("Player wires Media Session API and Screen Wake Lock safely", () => {
  const playerJs = fs.readFileSync(path.join(ROOT, "public", "js", "player.js"), "utf8");
  assert.match(playerJs, /function setupMediaSession\(/);
  assert.match(playerJs, /navigator\.mediaSession/);
  assert.match(playerJs, /function setupWakeLock\(/);
  assert.match(playerJs, /navigator\.wakeLock/);
  assert.match(playerJs, /setupMediaSession\(videoEl, video, prev, next\);/);
  assert.match(playerJs, /setupWakeLock\(videoEl\);/);
});

test("Sidebar active highlights avoid side-tab accent bars and mobile CSS follows desktop rules", () => {
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert.doesNotMatch(css, /\.tree-folder-head\.has-active-lesson\s*\{[^}]*border-left:\s*2px solid var\(--accent\)/s);
  assert.doesNotMatch(css, /\.tree-lesson\.active\s*\{[^}]*inset 3px 0 0 var\(--accent\)/s);
  const desktopTabsIdx = css.indexOf("/* --- Abas de Estudo do Tutor IA (Chat, Quiz, Flashcards) -------------------- */");
  const mobileSheetIdx = css.indexOf("/* Responsividade Mobile (≤640px): Bottom Sheet Encaixado (estilo YouTube) */");
  assert.ok(desktopTabsIdx !== -1 && mobileSheetIdx !== -1);
  assert.ok(mobileSheetIdx > desktopTabsIdx, "mobile <=640px Tutor block must come after desktop Tutor/Study rules");
});
