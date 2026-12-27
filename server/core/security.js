// Segurança HTTP, validação de origem, autorização administrativa e anti-CSRF
const crypto = require("crypto");
const net = require("net");
const { URL } = require("url");

function getClientIp(req) {
  return String(req?.socket?.remoteAddress || req?.ip || "").trim();
}

function isLocalRequest(req) {
  const ip = getClientIp(req);
  return ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1";
}

function getAllowedHostsList() {
  const raw = String(process.env.LP_ALLOWED_HOSTS || "");
  return raw
    .split(",")
    .map((h) => h.trim().toLowerCase().replace(/^\[|\]$/g, ""))
    .filter(Boolean);
}

// Anti DNS rebinding: aceita apenas "localhost", IPs literais (loopback ou LAN),
// HOST configurado explicitamente (exceto bind curinga 0.0.0.0/::) ou entradas
// em LP_ALLOWED_HOSTS. Nunca confia em nomes fixos ou wildcard implícito.
function isAllowedHostHeader(host) {
  if (!host) return true;
  let hostname;
  try {
    hostname = new URL(`http://${host}`).hostname.toLowerCase();
  } catch {
    return false;
  }
  const bare = hostname.replace(/^\[|\]$/g, "");
  if (bare === "localhost" || net.isIP(bare) !== 0) return true;
  const configured = String(process.env.HOST || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (configured && configured !== "0.0.0.0" && configured !== "::" && bare === configured) {
    return true;
  }
  const allowedList = getAllowedHostsList();
  return allowedList.includes(bare);
}

function verifyCsrfAndSafeOrigin(req) {
  if (!isAllowedHostHeader(req.headers?.host)) {
    return { ok: false, status: 403, error: "Host não autorizado." };
  }
  const fetchSite = req.headers?.["sec-fetch-site"];
  if (fetchSite === "cross-site" || fetchSite === "same-site") {
    return { ok: false, status: 403, error: "Requisição cross-site/same-site bloqueada por segurança." };
  }
  const host = req.headers?.host;
  const origin = req.headers?.origin;
  if (origin) {
    if (!host) {
      return { ok: false, status: 403, error: "Cabeçalho Host ausente para validar Origin." };
    }
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost !== String(host).toLowerCase()) {
        return { ok: false, status: 403, error: "Origem não autorizada (CSRF)." };
      }
    } catch {
      return { ok: false, status: 403, error: "Origem inválida." };
    }
  }
  const referer = req.headers?.referer;
  if (referer) {
    if (!host) {
      return { ok: false, status: 403, error: "Cabeçalho Host ausente para validar Referer." };
    }
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      if (refererHost !== String(host).toLowerCase()) {
        return { ok: false, status: 403, error: "Referer não autorizado (CSRF)." };
      }
    } catch {
      return { ok: false, status: 403, error: "Referer inválido." };
    }
  }
  return { ok: true };
}

function hasValidAdminToken(req) {
  const expected = String(process.env.LP_ADMIN_TOKEN || "");
  if (!expected) return false;
  let provided = "";
  const auth = req?.headers?.authorization;
  if (typeof auth === "string" && /^Bearer\s+/i.test(auth)) {
    provided = auth.replace(/^Bearer\s+/i, "").trim();
  } else if (typeof req?.headers?.["x-admin-token"] === "string") {
    provided = req.headers["x-admin-token"].trim();
  }
  if (!provided) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Autoriza apenas clientes locais (loopback real do socket) ou clientes remotos
// explicitamente habilitados (LP_REMOTE_ADMIN=1) e autenticados via LP_ADMIN_TOKEN.
// Nunca autoriza com base em cabeçalhos HTTP controláveis pelo cliente (Host, X-Forwarded-*).
function isAuthorizedAdminRequest(req) {
  if (isLocalRequest(req)) return true;
  if (process.env.LP_REMOTE_ADMIN === "1" && hasValidAdminToken(req)) {
    return true;
  }
  return false;
}

function requireAdminOrLocal(req, res, next) {
  const csrf = verifyCsrfAndSafeOrigin(req);
  if (!csrf.ok) {
    return res.status(csrf.status).json({ error: csrf.error });
  }
  if (!isAuthorizedAdminRequest(req)) {
    return res.status(403).json({
      error: "Acesso administrativo restrito a localhost ou cliente autenticado com LP_ADMIN_TOKEN (quando LP_REMOTE_ADMIN=1).",
    });
  }
  next();
}

module.exports = {
  isLocalRequest,
  isAuthorizedAdminRequest,
  hasValidAdminToken,
  isAllowedHostHeader,
  verifyCsrfAndSafeOrigin,
  requireAdminOrLocal,
};
