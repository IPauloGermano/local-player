const fs = require("fs");
const path = require("path");

const SPA_CSP_HEADER =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://i.ytimg.com https://*.ytimg.com; media-src 'self' blob:; font-src 'self' data:; connect-src 'self'; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";

const LOCAL_ASSET_ATTR_RE = /((?:href|src)=")(\/(?!\/)[^"?#]+\.(?:css|js|png|svg|webmanifest))(?:\?[^"]*)?(")/gi;

function assetVersionToken(publicDir, urlPath, pkgVersion) {
  const safeBase = path.resolve(publicDir);
  const rel = urlPath.replace(/^\/+/, "").split("/").join(path.sep);
  const candidate = path.resolve(safeBase, rel);
  const prefix = safeBase.endsWith(path.sep) ? safeBase : safeBase + path.sep;
  if (candidate !== safeBase && !candidate.startsWith(prefix)) {
    return pkgVersion;
  }
  try {
    const st = fs.statSync(candidate);
    return `${pkgVersion}-${Math.floor(st.mtimeMs).toString(36)}`;
  } catch {
    return pkgVersion;
  }
}

function buildVersionedIndexHtml(html, publicDir, pkgVersion = "0") {
  const ver = String(pkgVersion || "0");
  return String(html || "").replace(LOCAL_ASSET_ATTR_RE, (_m, open, assetPath, close) => {
    const token = assetVersionToken(publicDir, assetPath, ver);
    return `${open}${assetPath}?v=${token}${close}`;
  });
}

function createIndexHtmlRenderer(publicDir, pkgVersion = "0", checkIntervalMs = 5000) {
  const indexPath = path.join(publicDir, "index.html");
  let cachedHtml = null;
  let lastCheckedAt = 0;

  return function renderIndexHtml() {
    const now = Date.now();
    if (cachedHtml !== null && now - lastCheckedAt < checkIntervalMs) {
      return cachedHtml;
    }
    lastCheckedAt = now;
    const raw = fs.readFileSync(indexPath, "utf8");
    cachedHtml = buildVersionedIndexHtml(raw, publicDir, pkgVersion);
    return cachedHtml;
  };
}

module.exports = {
  SPA_CSP_HEADER,
  buildVersionedIndexHtml,
  createIndexHtmlRenderer,
};
