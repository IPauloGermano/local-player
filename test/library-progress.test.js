// Testes de persistência de progresso NO CAMINHO DA BIBLIOTECA (.courseplayer/progress.json).
// Valida:
//   1. libraryProgressFile aponta para <lib.path>/.courseplayer/progress.json
//   2. Salvar progresso de uma biblioteca grava diretamente em <lib.path>/.courseplayer/progress.json
//   3. Chaves dentro de <lib.path>/.courseplayer/progress.json são relativas (portabilidade total)
//   4. Leitura automática de bibliotecas que já contêm .courseplayer/progress.json prévio
//   5. Limpeza de progresso (/api/progress/clear) limpa no arquivo da biblioteca
//   6. Recuperação automática de backup (.bak / .bak.1) na biblioteca quando corrompido
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs/promises");
const fsSync = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { startTestServer: startServer } = require("./helpers/local-server");

const {
  libraryProgressDir,
  libraryProgressFile,
  libraryProgressBackupFile,
  libraryProgressBackup2File,
  readLibraryProgress,
  restoreLibraryProgressFromBackup,
} = require("../server.js");

function tmpDir(prefix) {
  return fsSync.mkdtempSync(path.join(os.tmpdir(), prefix));
}

async function postJson(base, urlPath, body) {
  const res = await fetch(base + urlPath, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => null) };
}

async function getJson(base, urlPath) {
  const res = await fetch(base + urlPath);
  return { status: res.status, data: await res.json().catch(() => null) };
}

async function patchJson(base, urlPath, body) {
  const res = await fetch(base + urlPath, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => null) };
}

async function deleteJson(base, urlPath) {
  const res = await fetch(base + urlPath, { method: "DELETE" });
  return { status: res.status, data: await res.json().catch(() => null) };
}

test("libraryProgress helpers: caminhos canônicos dentro da biblioteca", () => {
  const fakeLib = { id: "ext-1", path: "/mnt/pendrive/Cursos" };
  assert.strictEqual(libraryProgressDir(fakeLib), path.join("/mnt/pendrive/Cursos", ".courseplayer"));
  assert.strictEqual(libraryProgressFile(fakeLib), path.join("/mnt/pendrive/Cursos", ".courseplayer", "progress.json"));
  assert.strictEqual(libraryProgressBackupFile(fakeLib), path.join("/mnt/pendrive/Cursos", ".courseplayer", "progress.json.bak"));
  assert.strictEqual(libraryProgressBackup2File(fakeLib), path.join("/mnt/pendrive/Cursos", ".courseplayer", "progress.json.bak.1"));
});

test("progresso na biblioteca: salvar aula via API grava em <lib.path>/.courseplayer/progress.json de forma portável", async () => {
  const dataDir = tmpDir("lp-libprog-data-");
  const libDir = tmpDir("lp-libprog-lib-");
  
  // Cria estrutura de curso e vídeo na biblioteca externa
  const courseDir = path.join(libDir, "Curso React");
  await fs.mkdir(courseDir, { recursive: true });
  await fs.writeFile(path.join(courseDir, "Aula 01.mp4"), "dummy video content");

  const srv = await startServer(dataDir);
  try {
    // 1. Cadastra a biblioteca externa
    const regRes = await postJson(srv.base, "/api/libraries", {
      name: "Meus Cursos",
      path: libDir,
    });
    assert.strictEqual(regRes.status, 201);
    const libId = regRes.data.id;

    // 2. Salva o progresso da aula na biblioteca externa
    const saveRes = await postJson(srv.base, "/api/progress", {
      path: "Curso React/Aula 01.mp4",
      position: 145,
      duration: 600,
      completed: true,
      libraryId: libId,
    });
    assert.strictEqual(saveRes.status, 200);

    // 3. Verifica se o arquivo foi criado dentro da pasta da biblioteca
    const targetFile = path.join(libDir, ".courseplayer", "progress.json");
    const exists = await fs.access(targetFile).then(() => true).catch(() => false);
    assert.ok(exists, "arquivo .courseplayer/progress.json deve existir na raiz da biblioteca");

    // 4. Verifica o conteúdo: as chaves devem ser relativas (sem o ID da biblioteca hardcoded)
    const content = JSON.parse(await fs.readFile(targetFile, "utf8"));
    assert.ok(content["Curso React/Aula 01.mp4"], "deve conter a chave relativa da aula");
    assert.strictEqual(content["Curso React/Aula 01.mp4"].position, 145);
    assert.strictEqual(content["Curso React/Aula 01.mp4"].completed, true);

    // 5. Verifica se GET /api/progress expõe a chave com namespace libId\0rel
    const getRes = await getJson(srv.base, "/api/progress");
    assert.strictEqual(getRes.status, 200);
    const compositeKey = `${libId}\0Curso React/Aula 01.mp4`;
    assert.ok(getRes.data[compositeKey], "API deve retornar chave composta");
    assert.strictEqual(getRes.data[compositeKey].position, 145);

    const fixedTime = new Date("2020-01-01T00:00:00Z");
    await fs.utimes(targetFile, fixedTime, fixedTime);
    const before = await fs.stat(targetFile);
    const defaultSave = await postJson(srv.base, "/api/progress", {
      path: "Curso B/Aula.mp4", position: 10, duration: 90, completed: false,
    });
    assert.strictEqual(defaultSave.status, 200);
    assert.strictEqual((await fs.stat(targetFile)).mtimeMs, before.mtimeMs);
  } finally {
    await srv.stop();
    await fs.rm(dataDir, { recursive: true, force: true });
    await fs.rm(libDir, { recursive: true, force: true });
  }
});

test("progresso na biblioteca: biblioteca externa com .courseplayer/progress.json pré-existente carrega automaticamente", async () => {
  const dataDir = tmpDir("lp-libprog-pre-data-");
  const libDir = tmpDir("lp-libprog-pre-lib-");

  // Cria estrutura e pré-semeia .courseplayer/progress.json como se viesse de outro computador
  const courseDir = path.join(libDir, "Curso Python");
  await fs.mkdir(courseDir, { recursive: true });
  await fs.writeFile(path.join(courseDir, "Aula 01.mp4"), "dummy video");

  const courseplayerDir = path.join(libDir, ".courseplayer");
  await fs.mkdir(courseplayerDir, { recursive: true });
  await fs.writeFile(
    path.join(courseplayerDir, "progress.json"),
    JSON.stringify({
      "Curso Python/Aula 01.mp4": {
        position: 350,
        duration: 700,
        completed: false,
        updatedAt: Date.now() - 1000,
      },
    }),
  );

  const srv = await startServer(dataDir);
  try {
    // Cadastra a biblioteca no servidor
    const regRes = await postJson(srv.base, "/api/libraries", {
      name: "Python Lib",
      path: libDir,
    });
    assert.strictEqual(regRes.status, 201);
    const libId = regRes.data.id;

    // Consulta o progresso do servidor
    const getRes = await getJson(srv.base, "/api/progress");
    const compositeKey = `${libId}\0Curso Python/Aula 01.mp4`;
    assert.ok(getRes.data[compositeKey], "deve carregar o progresso pré-existente da biblioteca");
    assert.strictEqual(getRes.data[compositeKey].position, 350);
  } finally {
    await srv.stop();
    await fs.rm(dataDir, { recursive: true, force: true });
    await fs.rm(libDir, { recursive: true, force: true });
  }
});

test("progresso na biblioteca: clear de curso atualiza <lib.path>/.courseplayer/progress.json", async () => {
  const dataDir = tmpDir("lp-libprog-clear-data-");
  const libDir = tmpDir("lp-libprog-clear-lib-");

  const courseDir = path.join(libDir, "Curso Node");
  await fs.mkdir(courseDir, { recursive: true });
  await fs.writeFile(path.join(courseDir, "Aula 01.mp4"), "dummy video");

  const srv = await startServer(dataDir);
  try {
    const regRes = await postJson(srv.base, "/api/libraries", {
      name: "Node Lib",
      path: libDir,
    });
    const libId = regRes.data.id;

    // Salva aula 1
    await postJson(srv.base, "/api/progress", {
      path: "Curso Node/Aula 01.mp4",
      position: 100,
      duration: 200,
      completed: true,
      libraryId: libId,
    });

    const targetFile = path.join(libDir, ".courseplayer", "progress.json");
    let content = JSON.parse(await fs.readFile(targetFile, "utf8"));
    assert.ok(content["Curso Node/Aula 01.mp4"], "deve ter aula salva");

    // Limpa o progresso do curso
    const clearRes = await postJson(srv.base, "/api/progress/clear", {
      coursePath: "Curso Node",
      libraryId: libId,
    });
    assert.strictEqual(clearRes.status, 200);

    // Verifica no arquivo da biblioteca
    content = JSON.parse(await fs.readFile(targetFile, "utf8"));
    assert.strictEqual(content["Curso Node/Aula 01.mp4"], undefined, "aula deve ter sido removida do .courseplayer/progress.json");
  } finally {
    await srv.stop();
    await fs.rm(dataDir, { recursive: true, force: true });
    await fs.rm(libDir, { recursive: true, force: true });
  }
});

test("progresso na biblioteca: recuperação automática de .bak na biblioteca", async () => {
  const libDir = tmpDir("lp-libprog-rec-");
  const courseplayerDir = path.join(libDir, ".courseplayer");
  await fs.mkdir(courseplayerDir, { recursive: true });

  const progFile = path.join(courseplayerDir, "progress.json");
  const bakFile = path.join(courseplayerDir, "progress.json.bak");

  // Simula progress.json corrompido e backup íntegro
  await fs.writeFile(progFile, "{ json inválido corrompido");
  await fs.writeFile(
    bakFile,
    JSON.stringify({
      "Curso A/Aula.mp4": { position: 50, duration: 100, completed: true, updatedAt: 123 },
    }),
  );

  const fakeLib = { id: "ext-rec", name: "Rec Lib", path: libDir };
  const restored = await restoreLibraryProgressFromBackup(fakeLib);
  assert.strictEqual(restored, true, "deve ter restaurado do backup");

  const afterContent = JSON.parse(await fs.readFile(progFile, "utf8"));
  assert.strictEqual(afterContent["Curso A/Aula.mp4"].position, 50);

  // Verifica se o arquivo corrompido foi preservado com sufixo .corrupt-*
  const files = await fs.readdir(courseplayerDir);
  assert.ok(files.some((f) => f.includes(".corrupt-")), "deve preservar arquivo corrompido como .corrupt-<ts>");

  await fs.rm(libDir, { recursive: true, force: true });
});

test("bibliotecas: desativar biblioteca mantém no /api/tree com enabled:false e status:disabled, permitindo reativação e remoção", async () => {
  const dataDir = tmpDir("lp-libtoggle-data-");
  const libDir = tmpDir("lp-libtoggle-lib-");

  const courseDir = path.join(libDir, "Curso Go");
  await fs.mkdir(courseDir, { recursive: true });
  await fs.writeFile(path.join(courseDir, "Aula 01.mp4"), "dummy video");

  const srv = await startServer(dataDir);
  try {
    // 1. Cadastra a biblioteca externa
    const regRes = await postJson(srv.base, "/api/libraries", {
      name: "Cursos Go",
      path: libDir,
    });
    assert.strictEqual(regRes.status, 201);
    const libId = regRes.data.id;

    // 2. Verifica que /api/tree lista a biblioteca e seus cursos
    const tree1 = await getJson(srv.base, "/api/tree");
    assert.strictEqual(tree1.status, 200);
    const found1 = (tree1.data.libraries || []).find((l) => l.id === libId);
    assert.ok(found1, "biblioteca deve constar em /api/tree");
    assert.strictEqual(found1.enabled, true);
    assert.strictEqual(found1.status, "ok");
    assert.ok(found1.tree, "árvore deve estar presente");

    // 3. Desativa a biblioteca via PATCH
    const patchRes = await patchJson(srv.base, `/api/libraries/${encodeURIComponent(libId)}`, {
      enabled: false,
    });
    assert.strictEqual(patchRes.status, 200);
    assert.strictEqual(patchRes.data.enabled, false);

    // 4. Verifica que /api/tree AINDA contém a biblioteca (para a tela de configurações),
    // mas com enabled: false, status: 'disabled' e sem árvore (não escaneia)
    const tree2 = await getJson(srv.base, "/api/tree");
    assert.strictEqual(tree2.status, 200);
    const found2 = (tree2.data.libraries || []).find((l) => l.id === libId);
    assert.ok(found2, "biblioteca desativada NÃO deve sumir de /api/tree");
    assert.strictEqual(found2.enabled, false);
    assert.strictEqual(found2.status, "disabled");
    assert.strictEqual(found2.tree, null);

    // 5. Reativa a biblioteca
    const reactivateRes = await patchJson(srv.base, `/api/libraries/${encodeURIComponent(libId)}`, {
      enabled: true,
    });
    assert.strictEqual(reactivateRes.status, 200);
    assert.strictEqual(reactivateRes.data.enabled, true);

    // 6. Verifica que /api/tree volta a escanear e trazer a árvore da biblioteca
    const tree3 = await getJson(srv.base, "/api/tree");
    assert.strictEqual(tree3.status, 200);
    const found3 = (tree3.data.libraries || []).find((l) => l.id === libId);
    assert.ok(found3);
    assert.strictEqual(found3.enabled, true);
    assert.strictEqual(found3.status, "ok");
    assert.ok(found3.tree);

    // 7. Remove a biblioteca
    const delRes = await deleteJson(srv.base, `/api/libraries/${encodeURIComponent(libId)}`);
    assert.strictEqual(delRes.status, 200);
    assert.strictEqual(delRes.data.ok, true);

    // 8. Verifica que agora sim sumiu de /api/tree
    const tree4 = await getJson(srv.base, "/api/tree");
    assert.strictEqual(tree4.status, 200);
    const found4 = (tree4.data.libraries || []).find((l) => l.id === libId);
    assert.strictEqual(found4, undefined, "biblioteca removida não deve mais constar em /api/tree");
  } finally {
    await srv.stop();
    await fs.rm(dataDir, { recursive: true, force: true });
    await fs.rm(libDir, { recursive: true, force: true });
  }
});

test("progresso na biblioteca padrão portátil: preserva histórico com LP_DATA_DIR != LP_ROOT_DIR e resiste a desconexão/erro de escrita", async () => {
  const dataDir = tmpDir("lp-defext-data-");
  const rootDir = tmpDir("lp-defext-root-");
  const extDefaultDir = tmpDir("lp-defext-usb-");
  try {
    const courseDir = path.join(extDefaultDir, "Curso USB");
    await fs.mkdir(courseDir, { recursive: true });
    await fs.writeFile(path.join(courseDir, "Aula 01.mp4"), "video");
    await fs.writeFile(path.join(courseDir, "Aula 02.mp4"), "video");

    const cpDir = path.join(extDefaultDir, ".courseplayer");
    await fs.mkdir(cpDir, { recursive: true });
    const newerTs = Date.now() - 1000;
    const olderTs = newerTs - 50000;
    await fs.writeFile(
      path.join(cpDir, "progress.json"),
      JSON.stringify({
        "Curso USB/Aula 01.mp4": { position: 99, duration: 500, completed: true, updatedAt: olderTs },
        "Curso USB/Aula 02.mp4": { position: 150, duration: 500, completed: false, updatedAt: newerTs },
      }, null, 2),
    );

    // Espelho central tem entrada mais nova para Aula 01 (não deve ser sobrescrita pela antiga do USB)
    await fs.writeFile(
      path.join(dataDir, "progress.json"),
      JSON.stringify({
        "default\0Curso USB/Aula 01.mp4": { position: 240, duration: 500, completed: true, updatedAt: newerTs },
      }, null, 2),
    );
    await fs.writeFile(
      path.join(dataDir, "libraries.json"),
      JSON.stringify({ version: 1, libraries: [
        { id: "default", name: "Cursos USB", path: extDefaultDir, enabled: true, isDefault: true },
      ] }, null, 2),
    );

    const srv = await startServer(dataDir, { LP_ROOT_DIR: rootDir, LP_DISABLE_VOLUME_SYNC: "1" });
    try {
      const g1 = await getJson(srv.base, "/api/progress");
      assert.strictEqual(g1.status, 200);
      assert.strictEqual(g1.data["default\0Curso USB/Aula 01.mp4"].position, 240, "registro mais novo no central deve vencer");
      assert.strictEqual(g1.data["default\0Curso USB/Aula 02.mp4"].position, 150, "registro histórico exclusivo do USB deve ser preservado");

      // Novo save atualiza o espelho portátil sem perder o histórico
      const s1 = await postJson(srv.base, "/api/progress", {
        path: "Curso USB/Aula 02.mp4",
        position: 300,
        duration: 500,
        completed: false,
      });
      assert.strictEqual(s1.status, 200);
      const portable = JSON.parse(await fs.readFile(path.join(cpDir, "progress.json"), "utf8"));
      assert.strictEqual(portable["Curso USB/Aula 01.mp4"].position, 240);
      assert.strictEqual(portable["Curso USB/Aula 02.mp4"].position, 300);

      // Desconecta o pendrive (remove diretório externo): save ainda funciona no espelho central e NÃO recria diretório fantasma
      await fs.rm(extDefaultDir, { recursive: true, force: true });
      const s2 = await postJson(srv.base, "/api/progress", {
        path: "Curso USB/Aula 02.mp4",
        position: 340,
        duration: 500,
        completed: false,
      });
      assert.strictEqual(s2.status, 200);
      assert.strictEqual(fsSync.existsSync(extDefaultDir), false, "não deve recriar ponto de montagem desconectado");
      const g2 = await getJson(srv.base, "/api/progress");
      assert.strictEqual(g2.data["default\0Curso USB/Aula 01.mp4"].position, 240);
      assert.strictEqual(g2.data["default\0Curso USB/Aula 02.mp4"].position, 340);
    } finally {
      await srv.stop();
    }
  } finally {
    await fs.rm(dataDir, { recursive: true, force: true });
    await fs.rm(rootDir, { recursive: true, force: true });
    await fs.rm(extDefaultDir, { recursive: true, force: true });
  }
});
