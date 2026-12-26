"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");

function collectJsFiles(dir, recursive) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (recursive) {
        results.push(...collectJsFiles(fullPath, true));
      }
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      results.push(fullPath);
    }
  }
  return results;
}

const explicitFiles = [
  "server.js",
  "electron-main.js",
  path.join("public", "app.js"),
  path.join("public", "scope.js"),
].map((rel) => path.join(ROOT, rel));

const discovered = [
  ...collectJsFiles(path.join(ROOT, "public", "js"), false),
  ...collectJsFiles(path.join(ROOT, "server"), true),
];

const files = [...new Set([...explicitFiles, ...discovered])].sort();

let failed = 0;
for (const file of files) {
  if (!fs.existsSync(file)) {
    console.error(`[check] Missing file: ${path.relative(ROOT, file)}`);
    failed++;
    continue;
  }
  const res = spawnSync(process.execPath, ["--check", file], {
    stdio: "inherit",
  });
  if (res.error) {
    console.error(`[check] Failed to execute node --check for ${path.relative(ROOT, file)}:`, res.error.message);
    failed++;
  } else if (res.status !== 0) {
    failed++;
  }
}

if (failed > 0) {
  console.error(`[check] Syntax check failed for ${failed} file(s).`);
  process.exit(1);
}

console.log(`[check] OK (${files.length} files verified).`);
