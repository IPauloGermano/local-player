const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs/promises");
const fsSync = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { startTestServer: startServer } = require("./helpers/local-server");

const {
  probeMedia,
  isBrowserCompatibleVideo,
  parseByteRange,
  mediaUrlFromRel,
  clearTranscodeCache,
  transcodeJobs,
  transcodeQueue,
  transcodeHasActiveJobs,
  discardQueuedTranscodeJobsForLibrary,
  TRANSCODED_NAME_RE,
} = require("../server.js");

function tmpDir(prefix) {
  return fsSync.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test("transcode: isBrowserCompatibleVideo valida contêineres e codecs suportados", () => {
  assert.strictEqual(
    isBrowserCompatibleVideo({
      format_name: "mov,mp4,m4a,3gp,3g2,mj2",
      streams: [
        { codec_type: "video", codec_name: "h264" },
        { codec_type: "audio", codec_name: "aac" },
      ],
    }),
    true,
  );

  assert.strictEqual(
    isBrowserCompatibleVideo({
      format_name: "webm",
      streams: [
        { codec_type: "video", codec_name: "vp9" },
        { codec_type: "audio", codec_name: "opus" },
      ],
    }),
    true,
  );

  // MKV não é compatível direto no navegador
  assert.strictEqual(
    isBrowserCompatibleVideo({
      format_name: "matroska,webm",
      streams: [
        { codec_type: "video", codec_name: "h264" },
        { codec_type: "audio", codec_name: "aac" },
      ],
    }),
    false,
  );

  // Codec de vídeo exótico (ex: hevc/h265 ou mpeg2video)
  assert.strictEqual(
    isBrowserCompatibleVideo({
      format_name: "mp4",
      streams: [
        { codec_type: "video", codec_name: "hevc" },
        { codec_type: "audio", codec_name: "aac" },
      ],
    }),
    false,
  );

  // Sem stream de vídeo
  assert.strictEqual(
    isBrowserCompatibleVideo({
      format_name: "mp4",
      streams: [{ codec_type: "audio", codec_name: "aac" }],
    }),
    false,
  );
});

test("transcode: parseByteRange faz parsing correto de cabeçalhos HTTP Range", () => {
  assert.deepStrictEqual(parseByteRange("bytes=0-499"), { start: 0, end: 499 });
  assert.deepStrictEqual(parseByteRange("bytes=500-"), { start: 500, end: null });
  assert.deepStrictEqual(parseByteRange("bytes=-500"), { start: 0, end: 500 });
  assert.strictEqual(parseByteRange(""), null);
  assert.strictEqual(parseByteRange(null), null);
  assert.strictEqual(parseByteRange("invalido"), null);
});

test("transcode: TRANSCODED_NAME_RE valida formato de 24 hex", () => {
  assert.ok(TRANSCODED_NAME_RE.test("0123456789abcdef01234567.mp4"));
  assert.strictEqual(TRANSCODED_NAME_RE.test("short.mp4"), false);
  assert.strictEqual(TRANSCODED_NAME_RE.test("0123456789abcdef01234567.mp4.tmp"), false);
  assert.strictEqual(TRANSCODED_NAME_RE.test("../0123456789abcdef01234567.mp4"), false);
});

test("transcode: mediaUrlFromRel diferencia biblioteca padrão de bibliotecas externas", () => {
  const defaultLib = { id: "default", name: "Default" };
  const extLib = { id: "ext-123", name: "External" };
  assert.strictEqual(mediaUrlFromRel(defaultLib, "Curso 1/Aula 1.mp4"), "/media/Curso%201/Aula%201.mp4");
  assert.strictEqual(mediaUrlFromRel(extLib, "Curso 1/Aula 1.mp4"), "/media/ext-123/Curso%201/Aula%201.mp4");
});

test("transcode: endpoints /api/video/fallback, /transcoded e /api/transcode/clear", async () => {
  const dataDir = tmpDir("lp-transcode-test-");
  const srv = await startServer(dataDir);
  try {
    // 1. Fallback sem caminho ou com caminho inválido
    const res1 = await fetch(srv.base + "/api/video/fallback?path=");
    assert.strictEqual(res1.status, 400);

    // Traversal rejeitado
    const res2 = await fetch(srv.base + "/api/video/fallback?path=../../etc/passwd");
    assert.strictEqual(res2.status, 400);

    // Rota /transcoded/ com cache inexistente
    const res3 = await fetch(srv.base + "/transcoded/0123456789abcdef01234567.mp4");
    assert.strictEqual(res3.status, 404);

    // Rota /transcoded/ com nome inválido cai para próximo handler / 404
    const res4 = await fetch(srv.base + "/transcoded/invalid_name.mp4");
    assert.strictEqual(res4.status, 404);

    // Salva um progresso de teste para garantir que o clear de transcode NUNCA toca progress.json
    await fetch(srv.base + "/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: "Curso/Aula 1.mp4", position: 120, duration: 300, completed: false }),
    });

    // Cria um arquivo dummy no diretório de transcode
    const transcodeDir = path.join(dataDir, "transcoded");
    await fs.mkdir(transcodeDir, { recursive: true });
    const dummyFile = path.join(transcodeDir, "dummy.mp4");
    await fs.writeFile(dummyFile, "dummy video data");

    // Limpa o cache de transcode
    const clearRes = await fetch(srv.base + "/api/transcode/clear", { method: "POST" });
    assert.strictEqual(clearRes.status, 200);
    const clearData = await clearRes.json();
    assert.strictEqual(clearData.ok, true);

    // O arquivo dummy foi removido
    const exists = fsSync.existsSync(dummyFile);
    assert.strictEqual(exists, false);

    // O progresso em progress.json foi PRESERVADO
    const progRes = await fetch(srv.base + "/api/progress");
    const progData = await progRes.json();
    assert.ok(progData["default\0Curso/Aula 1.mp4"], "progresso deve permanecer intacto após limpar transcode");
  } finally {
    await srv.stop();
    await fs.rm(dataDir, { recursive: true, force: true });
  }
});

test("streaming: isClientDisconnectError filtra desconexões normais sem ocultar erros reais", () => {
  const { isClientDisconnectError } = require("../server/transcode/jobs");
  for (const code of ["ECONNRESET", "EPIPE", "ETIMEDOUT", "ECONNABORTED", "ERR_STREAM_PREMATURE_CLOSE"]) {
    assert.strictEqual(isClientDisconnectError({ code }), true, code + " deve ser ignorado");
  }
  assert.strictEqual(
    isClientDisconnectError({ message: "Request aborted" }, { aborted: true }, {}),
    true,
    "Request aborted com req.aborted deve ser ignorado",
  );
  // Erros reais de leitura / sistema de arquivos NÃO podem ser mascarados
  for (const code of ["EIO", "ENOENT", "EACCES", "ENODEV", "EISDIR"]) {
    assert.strictEqual(isClientDisconnectError({ code }), false, code + " NÃO deve ser ocultado");
  }
  assert.strictEqual(isClientDisconnectError(new Error("I/O failure")), false);
});

test("streaming HTTP: suporta Range requests (seek 206), 416 e desconexão abrupta sem erro no servidor", async () => {
  const http = require("node:http");
  const dataDir = tmpDir("lp-stream-range-");
  const courseDir = path.join(dataDir, "Curso Stream");
  await fs.mkdir(courseDir, { recursive: true });
  const payload = Buffer.alloc(1024 * 512, 0x41);
  for (let i = 0; i < payload.length; i += 4096) payload[i] = (i >> 12) & 0xff;
  await fs.writeFile(path.join(courseDir, "Aula.mp4"), payload);

  const srv = await startServer(dataDir, { LP_DISABLE_VOLUME_SYNC: "1" });
  try {
    // 1. Download completo (200 OK) com Accept-Ranges
    const fullRes = await fetch(srv.base + "/media/Curso%20Stream/Aula.mp4");
    assert.strictEqual(fullRes.status, 200);
    assert.strictEqual(fullRes.headers.get("accept-ranges"), "bytes");
    assert.strictEqual((await fullRes.arrayBuffer()).byteLength, payload.length);

    // 2. HTTP Range / seek parcial (206 Partial Content)
    const rangeRes = await fetch(srv.base + "/media/Curso%20Stream/Aula.mp4", {
      headers: { Range: "bytes=4096-8191" },
    });
    assert.strictEqual(rangeRes.status, 206);
    assert.strictEqual(rangeRes.headers.get("content-range"), `bytes 4096-8191/${payload.length}`);
    const chunk = Buffer.from(await rangeRes.arrayBuffer());
    assert.strictEqual(chunk.length, 4096);
    assert.deepStrictEqual(chunk, payload.subarray(4096, 8192));

    // 3. Range inválido -> 416
    const badRange = await fetch(srv.base + "/media/Curso%20Stream/Aula.mp4", {
      headers: { Range: `bytes=${payload.length + 100}-` },
    });
    assert.strictEqual(badRange.status, 416);

    // 4. Desconexão abrupta do cliente durante streaming não deve gerar erro no log do servidor
    const beforeLog = srv.output();
    await new Promise((resolve, reject) => {
      const u = new URL("/media/Curso%20Stream/Aula.mp4", srv.base);
      const req = http.get({ hostname: u.hostname, port: u.port, path: u.pathname }, (res) => {
        res.once("data", () => {
          req.destroy();
          resolve();
        });
      });
      req.on("error", () => resolve());
    });
    await new Promise((r) => setTimeout(r, 100));

    // Servidor permanece saudável para novas requisições e sem erro espúrio de aborted/ECONNRESET
    const afterRes = await fetch(srv.base + "/media/Curso%20Stream/Aula.mp4", {
      headers: { Range: "bytes=0-15" },
    });
    assert.strictEqual(afterRes.status, 206);
    const addedLog = srv.output().slice(beforeLog.length);
    assert.strictEqual(/Request aborted|ECONNRESET|EPIPE|ECONNABORTED/.test(addedLog), false);
  } finally {
    await srv.stop();
    await fs.rm(dataDir, { recursive: true, force: true });
  }
});
