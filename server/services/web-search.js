// Web Search, Leitura Segura de Páginas e Navegação Web (Text-Only) com proteção Anti-SSRF
const http = require("http");
const https = require("https");
const net = require("net");
const dns = require("dns").promises;
const { URL } = require("url");

// 1. Validador de Segurança Anti-SSRF (IPs privados, loopback, metadata APIs, CGNAT e IPv6)
function isPrivateIpv4(ip) {
  if (!ip || typeof ip !== "string") return true;
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) return true;
  if (parts[0] === 0) return true; // 0.0.0.0/8 (RFC 1122)
  if (parts[0] === 10) return true; // 10.0.0.0/8 (RFC 1918)
  if (parts[0] === 127) return true; // 127.0.0.0/8 (Loopback)
  if (parts[0] === 169 && parts[1] === 254) return true; // 169.254.0.0/16 (Link-local / Cloud Metadata)
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true; // 172.16.0.0/12 (RFC 1918)
  if (parts[0] === 192 && parts[1] === 168) return true; // 192.168.0.0/16 (RFC 1918)
  if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true; // 100.64.0.0/10 (CGNAT / RFC 6598)
  if (parts[0] === 192 && parts[1] === 0 && parts[2] === 2) return true; // TEST-NET-1 (RFC 5737)
  if (parts[0] === 198 && parts[1] === 51 && parts[2] === 100) return true; // TEST-NET-2 (RFC 5737)
  if (parts[0] === 203 && parts[1] === 0 && parts[2] === 113) return true; // TEST-NET-3 (RFC 5737)
  if (parts[0] === 198 && (parts[1] === 18 || parts[1] === 19)) return true; // 198.18.0.0/15 (Benchmark)
  if (parts[0] >= 224) return true; // 224.0.0.0/4 (Multicast / Reserved / Broadcast)
  return false;
}

function expandIPv6(ip) {
  if (!ip || typeof ip !== "string") return null;
  let str = ip.trim().toLowerCase();
  const v4Match = str.match(/(.*):(\d+\.\d+\.\d+\.\d+)$/);
  if (v4Match) {
    const v4Parts = v4Match[2].split(".").map(Number);
    if (v4Parts.length !== 4 || v4Parts.some((p) => isNaN(p) || p < 0 || p > 255)) return null;
    const w6 = ((v4Parts[0] << 8) | v4Parts[1]).toString(16);
    const w7 = ((v4Parts[2] << 8) | v4Parts[3]).toString(16);
    str = (v4Match[1] ? v4Match[1] : "::") + ":" + w6 + ":" + w7;
  }
  let parts;
  if (str.includes("::")) {
    const halves = str.split("::");
    if (halves.length > 2) return null;
    const left = halves[0] ? halves[0].split(":") : [];
    const right = halves[1] ? halves[1].split(":") : [];
    const missing = 8 - (left.length + right.length);
    if (missing < 0) return null;
    const middle = new Array(missing).fill("0");
    parts = [...left, ...middle, ...right];
  } else {
    parts = str.split(":");
  }
  if (parts.length !== 8) return null;
  const words = [];
  for (const p of parts) {
    if (!/^[0-9a-f]{1,4}$/i.test(p)) return null;
    words.push(parseInt(p, 16));
  }
  return words;
}

function isPrivateIp(ip) {
  if (!ip || typeof ip !== "string") return true;
  const trimmed = ip.trim().replace(/^\[|\]$/g, "");
  if (net.isIPv4(trimmed)) {
    return isPrivateIpv4(trimmed);
  }
  const words = expandIPv6(trimmed);
  if (!words) return true;

  if (words.every((w, i) => (i === 7 ? w === 1 : w === 0))) return true; // ::1
  if (words.every((w) => w === 0)) return true; // ::

  const isV4Mapped =
    words[0] === 0 &&
    words[1] === 0 &&
    words[2] === 0 &&
    words[3] === 0 &&
    words[4] === 0 &&
    words[5] === 0xffff;
  const isV4Compat =
    words[0] === 0 &&
    words[1] === 0 &&
    words[2] === 0 &&
    words[3] === 0 &&
    words[4] === 0 &&
    words[5] === 0;
  const isV4Translated =
    words[0] === 0 &&
    words[1] === 0 &&
    words[2] === 0 &&
    words[3] === 0 &&
    words[4] === 0xffff &&
    words[5] === 0;
  const isNat64WellKnown =
    words[0] === 0x0064 &&
    words[1] === 0xff9b &&
    words[2] === 0 &&
    words[3] === 0 &&
    words[4] === 0 &&
    words[5] === 0;
  const isNat64LocalUse =
    words[0] === 0x0064 &&
    words[1] === 0xff9b &&
    words[2] === 0x0001;
  if (isV4Mapped || isV4Compat || isV4Translated || isNat64WellKnown) {
    const v4 = [
      words[6] >> 8,
      words[6] & 0xff,
      words[7] >> 8,
      words[7] & 0xff,
    ].join(".");
    return isPrivateIpv4(v4);
  }
  if (isNat64LocalUse) return true; // 64:ff9b:1::/48 local-use NAT64
  if (words[0] === 0x2001 && words[1] === 0x0000) return true; // Teredo 2001::/32

  if (words[0] === 0x2002) {
    const v4 = [
      words[1] >> 8,
      words[1] & 0xff,
      words[2] >> 8,
      words[2] & 0xff,
    ].join(".");
    return isPrivateIpv4(v4);
  }

  if ((words[0] & 0xfe00) === 0xfc00) return true; // ULA fc00::/7
  if ((words[0] & 0xffc0) === 0xfe80) return true; // Link-local fe80::/10
  if ((words[0] & 0xff00) === 0xff00) return true; // Multicast ff00::/8
  if (words[0] === 0x2001 && words[1] === 0x0db8) return true; // Doc 2001:db8::/32

  return false;
}

const ALLOWED_WEB_PORTS = new Set([80, 443, 8080, 8443]);

async function validateSafeUrl(rawUrl, opts = {}) {
  try {
    if (!rawUrl || typeof rawUrl !== "string") {
      return { ok: false, error: "URL inválida ou vazia." };
    }
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false, error: `Protocolo "${parsed.protocol}" não permitido (apenas http/https).` };
    }
    const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, "");
    const cleanHost = hostname.replace(/^\[|\]$/g, "");
    if (
      !hostname ||
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal") ||
      hostname.endsWith(".onion")
    ) {
      return { ok: false, error: `Acesso ao host "${hostname}" bloqueado por segurança (SSRF).` };
    }

    const port = parsed.port
      ? Number(parsed.port)
      : parsed.protocol === "https:"
        ? 443
        : 80;
    if (!Number.isFinite(port) || port < 1 || port > 65535) {
      return { ok: false, error: `Porta inválida "${parsed.port}".` };
    }
    if (!opts.allowAnyPort && !ALLOWED_WEB_PORTS.has(port)) {
      return { ok: false, error: `Porta "${port}" não permitida por segurança (SSRF).` };
    }

    let validatedIp = null;
    let family = 4;

    if (net.isIP(cleanHost)) {
      if (isPrivateIp(cleanHost)) {
        return { ok: false, error: `Acesso a IP privado "${cleanHost}" bloqueado por segurança (SSRF).` };
      }
      validatedIp = cleanHost;
      family = net.isIP(cleanHost);
    } else {
      let resolvedIps = [];
      try {
        const withTimeout = (p, ms = 4000) =>
          Promise.race([
            p,
            new Promise((_, rej) => {
              const t = setTimeout(() => rej(new Error("DNS timeout")), ms);
              if (t.unref) t.unref();
            }),
          ]);
        const [a4, a6] = await Promise.all([
          withTimeout(dns.resolve4(hostname)).catch(() => []),
          withTimeout(dns.resolve6(hostname)).catch(() => []),
        ]);
        resolvedIps = [...a4, ...a6];
      } catch {}

      if (!resolvedIps.length) {
        try {
          const l = await Promise.race([
            dns.lookup(hostname, { all: true }),
            new Promise((_, rej) => {
              const t = setTimeout(() => rej(new Error("DNS lookup timeout")), 4000);
              if (t.unref) t.unref();
            }),
          ]);
          resolvedIps = (l || []).map((x) => x.address);
        } catch (lookupErr) {
          return { ok: false, error: `Não foi possível resolver o domínio "${hostname}": ${lookupErr.message}` };
        }
      }

      if (!resolvedIps.length) {
        return { ok: false, error: `Não foi possível resolver o domínio "${hostname}".` };
      }

      for (const addr of resolvedIps) {
        if (isPrivateIp(addr)) {
          return { ok: false, error: `Host "${hostname}" resolve para IP privado "${addr}" (bloqueado por SSRF).` };
        }
      }

      validatedIp = resolvedIps[0];
      family = net.isIP(validatedIp) || 4;
    }

    return {
      ok: true,
      url: parsed.href,
      parsed,
      hostname,
      port,
      validatedIp,
      family,
    };
  } catch (err) {
    return { ok: false, error: `URL inválida: ${err.message}` };
  }
}

// Bloqueia hosts de metadata de nuvem e endereços link-local em IPv4/IPv6
// (incluindo IPv4-mapped ::ffff:, IPv4-compat :: e 6to4 2002::), preservando
// loopback (127.0.0.1/::1/localhost) e LAN para provedores locais.
function isLinkLocalOrMetadataHost(rawHost) {
  const h = String(rawHost || "").trim().replace(/^\[|\]$/g, "").toLowerCase().replace(/\.+$/, "");
  if (!h) return false;
  if (
    h === "metadata.google.internal" ||
    h.endsWith(".metadata.google.internal") ||
    h === "metadata.goog" ||
    h === "100.100.100.200" ||
    h === "168.63.129.16"
  ) {
    return true;
  }
  if (net.isIPv4(h)) {
    const parts = h.split(".").map(Number);
    return parts.length === 4 && parts[0] === 169 && parts[1] === 254;
  }
  const words = expandIPv6(h);
  if (!words) return false;

  // Link-local fe80::/10
  if ((words[0] & 0xffc0) === 0xfe80) return true;
  // AWS EC2 IPv6 metadata fd00:ec2::254
  if (
    words[0] === 0xfd00 &&
    words[1] === 0x0ec2 &&
    words[2] === 0 &&
    words[3] === 0 &&
    words[4] === 0 &&
    words[5] === 0 &&
    words[6] === 0 &&
    words[7] === 0x0254
  ) {
    return true;
  }
  // IPv4-mapped (::ffff:a.b.c.d) / IPv4-compat (::a.b.c.d) / IPv4-translated / NAT64
  const isV4Mapped =
    words[0] === 0 && words[1] === 0 && words[2] === 0 &&
    words[3] === 0 && words[4] === 0 && words[5] === 0xffff;
  const isV4Compat =
    words[0] === 0 && words[1] === 0 && words[2] === 0 &&
    words[3] === 0 && words[4] === 0 && words[5] === 0;
  const isV4Translated =
    words[0] === 0 && words[1] === 0 && words[2] === 0 &&
    words[3] === 0 && words[4] === 0xffff && words[5] === 0;
  const isNat64WellKnown =
    words[0] === 0x0064 && words[1] === 0xff9b &&
    words[2] === 0 && words[3] === 0 && words[4] === 0 && words[5] === 0;
  if (isV4Mapped || isV4Compat || isV4Translated || isNat64WellKnown) {
    const o0 = words[6] >> 8;
    const o1 = words[6] & 0xff;
    const o2 = words[7] >> 8;
    const o3 = words[7] & 0xff;
    if (o0 === 169 && o1 === 254) return true;
    if (o0 === 100 && o1 === 100 && o2 === 100 && o3 === 200) return true;
    if (o0 === 168 && o1 === 63 && o2 === 129 && o3 === 16) return true;
  }
  if (words[0] === 0x0064 && words[1] === 0xff9b && words[2] === 0x0001) return true;
  if (words[0] === 0x2001 && words[1] === 0x0000) return true;
  // 6to4 (2002:a9fe:xxxx::)
  if (words[0] === 0x2002) {
    return (words[1] >> 8) === 169 && (words[1] & 0xff) === 254;
  }
  return false;
}

// Validador de endpoint LLM configurado pelo operador (Central de IA).
// Difere do validateSafeUrl: o baseUrl do provedor LLM é configuração própria
// do operador (rota admin/local), não URL remota não-confiável. Provedores
// locais (Ollama, LM Studio, llama.cpp) rodam em loopback com portas
// próprias (ex.: 11434, 1234, 8080) e devem ser aceitos. Mantém o básico:
// apenas http/https, hostname presente (exceto .onion e link-local/metadata)
// e porta válida. Sem DNS pinning e sem seguir redirects (redirect: "manual").
async function validateLlmEndpointUrl(rawUrl) {
  try {
    if (!rawUrl || typeof rawUrl !== "string") {
      return { ok: false, error: "URL inválida ou vazia." };
    }
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false, error: `Protocolo "${parsed.protocol}" não permitido (apenas http/https).` };
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || hostname.endsWith(".onion")) {
      return { ok: false, error: `Host "${parsed.hostname || ""}" não permitido.` };
    }
    if (isLinkLocalOrMetadataHost(hostname)) {
      return { ok: false, error: `Host de metadata/link-local bloqueado por segurança: ${hostname}` };
    }
    const port = parsed.port
      ? Number(parsed.port)
      : parsed.protocol === "https:"
        ? 443
        : 80;
    if (!Number.isFinite(port) || port < 1 || port > 65535) {
      return { ok: false, error: `Porta inválida "${parsed.port}".` };
    }
    return { ok: true, url: parsed.href, hostname, port };
  } catch (err) {
    return { ok: false, error: `URL inválida: ${err.message}` };
  }
}

// 2. Leitor Seguro de Páginas Web (com limite de tamanho, timeout, redirects validados e socket pinado)
async function fetchSafeWebPage(rawUrl, maxBytes = 1.5 * 1024 * 1024, timeoutMs = 8000, maxRedirects = 3, externalSignal = null) {
  let currentUrl = rawUrl;
  let redirects = 0;
  const deadline = Date.now() + Math.max(500, timeoutMs);

  while (redirects <= maxRedirects) {
    if (externalSignal && externalSignal.aborted) {
      return { ok: false, error: "Requisição cancelada." };
    }
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) {
      return { ok: false, error: "Tempo limite total esgotado." };
    }
    const valid = await validateSafeUrl(currentUrl);
    if (!valid.ok) return { ok: false, error: valid.error };

    const parsed = new URL(valid.url);
    const isHttps = parsed.protocol === "https:";
    const mod = isHttps ? https : http;

    const result = await new Promise((resolve) => {
      let settled = false;
      let wallTimer = null;
      let req = null;
      const onAbort = () => {
        if (req) req.destroy();
        finish({ ok: false, error: "Requisição cancelada." });
      };
      const finish = (val) => {
        if (!settled) {
          settled = true;
          if (wallTimer) clearTimeout(wallTimer);
          if (externalSignal) externalSignal.removeEventListener("abort", onAbort);
          resolve(val);
        }
      };

      const hopRemaining = Math.max(100, deadline - Date.now());
      wallTimer = setTimeout(() => {
        if (req) req.destroy();
        finish({ ok: false, error: "Tempo limite total esgotado." });
      }, hopRemaining);
      if (wallTimer.unref) wallTimer.unref();

      if (externalSignal) {
        if (externalSignal.aborted) {
          return finish({ ok: false, error: "Requisição cancelada." });
        }
        externalSignal.addEventListener("abort", onAbort, { once: true });
      }

      req = mod.request(
        parsed,
        {
          method: "GET",
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            Accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.7",
            "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
            Host: parsed.host,
          },
          lookup: (hostname, opts, cb) => {
            if (opts && opts.all) {
              cb(null, [{ address: valid.validatedIp, family: valid.family }]);
            } else {
              cb(null, valid.validatedIp, valid.family);
            }
          },
          timeout: hopRemaining,
        },
        (res) => {
          const status = res.statusCode || 0;
          if (status >= 300 && status < 400) {
            const location = res.headers.location;
            req.destroy();
            if (!location) {
              return finish({ ok: false, error: "Redirecionamento sem cabeçalho Location." });
            }
            try {
              const resolved = new URL(location, valid.url).href;
              return finish({ redirect: true, nextUrl: resolved });
            } catch (err) {
              return finish({ ok: false, error: `Redirecionamento inválido: ${err.message}` });
            }
          }

          if (status < 200 || status >= 300) {
            req.destroy();
            return finish({ ok: false, error: `HTTP ${status} ao acessar a página.` });
          }

          const contentType = res.headers["content-type"] || "";
          if (
            contentType &&
            !contentType.includes("text") &&
            !contentType.includes("html") &&
            !contentType.includes("xml") &&
            !contentType.includes("json")
          ) {
            req.destroy();
            return finish({ ok: false, error: `Tipo de conteúdo não suportado (${contentType}).` });
          }

          const chunks = [];
          let totalBytes = 0;
          let truncated = false;

          res.on("data", (chunk) => {
            if (settled) return;
            totalBytes += chunk.length;
            if (totalBytes > maxBytes) {
              truncated = true;
              const allowed = chunk.length - (totalBytes - maxBytes);
              if (allowed > 0) chunks.push(chunk.subarray(0, allowed));
              req.destroy();
              res.destroy();
              const buf = Buffer.concat(chunks);
              finish({ ok: true, html: buf.toString("utf8"), url: valid.url, truncated: true });
            } else {
              chunks.push(chunk);
            }
          });

          res.on("end", () => {
            if (settled) return;
            const buf = Buffer.concat(chunks);
            finish({ ok: true, html: buf.toString("utf8"), url: valid.url, truncated });
          });

          res.on("error", (err) => {
            finish({ ok: false, error: (err && err.message) || "Erro ao ler resposta." });
          });
        }
      );

      req.on("timeout", () => {
        req.destroy();
        finish({ ok: false, error: "Tempo limite de conexão esgotado." });
      });

      req.on("error", (err) => {
        finish({ ok: false, error: (err && err.message) || "Erro ao baixar página." });
      });

      req.end();
    });

    if (result.redirect) {
      currentUrl = result.nextUrl;
      redirects++;
      continue;
    }

    return result;
  }

  return { ok: false, error: "Excedido o limite de redirecionamentos." };
}

// 3. Conversor de HTML para Markdown Estruturado (Reader Mode)
function htmlToCleanMarkdown(html, baseUrl = "") {
  if (typeof html !== "string" || !html.trim()) return "";

  let text = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, "")
    .replace(/<svg[\s\S]*?<\/svg>/gi, "")
    .replace(/<nav[\s\S]*?<\/nav>/gi, "")
    .replace(/<footer[\s\S]*?<\/footer>/gi, "")
    .replace(/<header[\s\S]*?<\/header>/gi, "")
    .replace(/<aside[\s\S]*?<\/aside>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "");

  // Headings
  text = text.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "\n\n# $1\n\n");
  text = text.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "\n\n## $1\n\n");
  text = text.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n\n### $1\n\n");
  text = text.replace(/<h[4-6][^>]*>([\s\S]*?)<\/h[4-6]>/gi, "\n\n#### $1\n\n");

  // Code blocks & pre
  text = text.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, "\n\n```\n$1\n```\n\n");
  text = text.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, "\n\n```\n$1\n```\n\n");
  text = text.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, "`$1`");

  // Links (linear attribute scan to avoid superlinear regex backtracking)
  text = text.replace(/<a\s([^>]{0,2048})>([\s\S]{0,2048}?)<\/a>/gi, (_, attrs, content) => {
    const hm = /\bhref\s*=\s*["']([^"']{0,2048})["']/i.exec(attrs);
    if (!hm) return content;
    const href = hm[1];
    const cleanContent = content.replace(/<[^>]+>/g, "").trim();
    if (!cleanContent) return "";
    let fullUrl = href;
    try {
      if (baseUrl && !href.startsWith("http://") && !href.startsWith("https://")) {
        fullUrl = new URL(href, baseUrl).href;
      }
    } catch {}
    return `[${cleanContent}](${fullUrl})`;
  });

  // Lists
  text = text.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n* $1");
  text = text.replace(/<\/(?:ul|ol)>/gi, "\n\n");

  // Paragraphs and breaks
  text = text.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, "\n\n$1\n\n");
  text = text.replace(/<br\s*\/?>/gi, "\n");

  // Strip remaining HTML tags
  text = text.replace(/<[^>]+>/g, " ");

  // Unescape entities
  text = text
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

  return text
    .replace(/[ \t]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// 4. Árvore de Acessibilidade Textual para Modelos Text-Only
function htmlToAccessibilityTree(html, url = "") {
  const cleanMd = htmlToCleanMarkdown(html, url);
  const elements = [];
  let elId = 1;

  const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g;
  let match;
  while ((match = linkRegex.exec(cleanMd)) !== null && elements.length < 30) {
    elements.push({ id: elId++, type: "link", text: match[1], target: match[2] });
  }

  const lines = cleanMd.split("\n").slice(0, 100);
  const truncatedText = lines.join("\n").slice(0, 8000);

  return {
    url,
    content: truncatedText,
    interactiveElements: elements,
  };
}

// 5. Motor de Pesquisa na Web (DuckDuckGo / SearXNG / Custom em Puro Node.js)
function parseDuckDuckGoHtml(html) {
  if (typeof html !== "string") return [];
  const results = [];
  // Limita tamanho analisado e divide por marcador fixo (evita backtracking cúbico)
  const bounded = html.length > 512 * 1024 ? html.slice(0, 512 * 1024) : html;
  const parts = bounded.split(/<div[^>]{0,256}class=["'][^"']{0,128}result\s+results_links[^"']{0,128}["'][^>]{0,256}>/i);

  for (let i = 1; i < parts.length && results.length < 5; i++) {
    const block = parts[i].slice(0, 8192);
    const titleMatch = /<a[^>]{0,256}class=["'][^"']{0,128}result__snippet[^"']{0,128}["'][^>]{0,256}>([\s\S]{0,1024}?)<\/a>/i.exec(block) ||
                       /<a[^>]{0,256}class=["'][^"']{0,128}result__url[^"']{0,128}["'][^>]{0,256}>([\s\S]{0,512}?)<\/a>/i.exec(block);
    const linkMatch = /<a[^>]{0,256}class=["'][^"']{0,128}result__url[^"']{0,128}["'][^>]{0,256}href=["']([^"']{1,1024})["']/i.exec(block) ||
                      /<a[^>]{0,256}href=["']([^"']{1,1024})["'][^>]{0,256}class=["'][^"']{0,128}result__url/i.exec(block);
    const snippetMatch = /<a[^>]{0,256}class=["'][^"']{0,128}result__snippet[^"']{0,128}["'][^>]{0,256}>([\s\S]{0,1024}?)<\/a>/i.exec(block) ||
                         /<div[^>]{0,256}class=["'][^"']{0,128}result__snippet[^"']{0,128}["'][^>]{0,256}>([\s\S]{0,1024}?)<\/div>/i.exec(block);

    const rawUrl = linkMatch ? linkMatch[1] : "";
    let cleanUrl = rawUrl;
    if (rawUrl.includes("uddg=")) {
      try {
        const u = new URL(rawUrl, "https://duckduckgo.com");
        cleanUrl = decodeURIComponent(u.searchParams.get("uddg") || rawUrl);
      } catch {}
    }

    const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, "").trim() : "";
    const snippet = snippetMatch ? snippetMatch[1].replace(/<[^>]+>/g, "").trim() : "";

    if (cleanUrl && (title || snippet)) {
      results.push({
        title: title || cleanUrl,
        url: cleanUrl,
        snippet: snippet.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"'),
      });
    }
  }

  if (results.length === 0) {
    const genericLinkRegex = /<a[^>]{0,256}class=["'][^"']{0,128}result__url[^"']{0,128}["'][^>]{0,256}href=["']([^"']{1,1024})["'][^>]{0,256}>([\s\S]{0,512}?)<\/a>/gi;
    let lm;
    while ((lm = genericLinkRegex.exec(bounded)) !== null && results.length < 5) {
      let cleanUrl = lm[1];
      if (cleanUrl.includes("uddg=")) {
        try {
          const u = new URL(cleanUrl, "https://duckduckgo.com");
          cleanUrl = decodeURIComponent(u.searchParams.get("uddg") || cleanUrl);
        } catch {}
      }
      results.push({
        title: lm[2].replace(/<[^>]+>/g, "").trim() || cleanUrl,
        url: cleanUrl,
        snippet: "",
      });
    }
  }

  return results;
}

async function performWebSearch(query, maxResults = 3, customEndpoint = "") {
  if (!query || typeof query !== "string" || !query.trim()) return [];
  const cleanQuery = query.trim().slice(0, 200);

  try {
    const searchUrl = customEndpoint && customEndpoint.trim()
      ? customEndpoint.replace("{query}", encodeURIComponent(cleanQuery))
      : `https://html.duckduckgo.com/html/?q=${encodeURIComponent(cleanQuery)}`;

    const pageRes = await fetchSafeWebPage(searchUrl, 1024 * 1024, 7000);
    if (!pageRes.ok || !pageRes.html) {
      return [];
    }

    const rawResults = parseDuckDuckGoHtml(pageRes.html);
    const validResults = [];
    for (const r of rawResults) {
      if (validResults.length >= maxResults) break;
      const v = await validateSafeUrl(r.url);
      if (v.ok) {
        validResults.push({
          title: r.title,
          url: v.url,
          snippet: r.snippet,
        });
      }
    }
    return validResults;
  } catch (err) {
    return [];
  }
}

// 6. Recuperação e Síntese de Páginas da Web para Injeção no Contexto do Tutor
async function fetchAndSummarizeWebSources(query, maxPages = 2, maxResults = 3, onStatus = null) {
  if (typeof onStatus === "function") {
    onStatus({ status: "searching", query });
  }

  const searchResults = await performWebSearch(query, maxResults);
  if (!searchResults || searchResults.length === 0) {
    return { query, sources: [], content: "" };
  }

  const sources = [];
  const contentBlocks = [];

  for (let i = 0; i < Math.min(searchResults.length, maxPages); i++) {
    const item = searchResults[i];
    if (typeof onStatus === "function") {
      onStatus({ status: "reading", url: item.url, title: item.title });
    }

    const pageRes = await fetchSafeWebPage(item.url, 1024 * 1024, 6000);
    if (pageRes.ok && pageRes.html) {
      const cleanMd = htmlToCleanMarkdown(pageRes.html, item.url);
      if (cleanMd && cleanMd.length > 50) {
        const truncated = cleanMd.slice(0, 10000);
        contentBlocks.push(
          `### FONTE [${i + 1}]: ${item.title}\nURL: ${item.url}\n\n${truncated}`
        );
        sources.push({ title: item.title, url: item.url });
      }
    } else if (item.snippet) {
      contentBlocks.push(
        `### FONTE [${i + 1}]: ${item.title}\nURL: ${item.url}\nResumo / Snippet:\n${item.snippet}`
      );
      sources.push({ title: item.title, url: item.url });
    }
  }

  return {
    query,
    sources,
    content: contentBlocks.join("\n\n---\n\n"),
  };
}

// 7. Extração de ID, Verificação de Disponibilidade e Busca de Vídeos Verificados
function extractYouTubeId(url) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const m = trimmed.match(/(?:youtube(?:-nocookie)?\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
  return m ? m[1] : null;
}

async function verifyYouTubeVideo(idOrUrl, timeoutMs = 5000) {
  const id = extractYouTubeId(idOrUrl);
  if (!id) return { valid: false, error: "ID de vídeo inválido." };

  const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`;
  const res = await fetchSafeWebPage(oembedUrl, 100 * 1024, timeoutMs);
  if (!res.ok || !res.html) {
    return { valid: false, id, error: "Vídeo indisponível, privado ou excluído." };
  }
  try {
    const data = JSON.parse(res.html);
    if (!data || (data.type !== "video" && !data.title)) {
      return { valid: false, id, error: "Conteúdo não é um vídeo reproduzível." };
    }
    return {
      valid: true,
      id,
      title: data.title || "Vídeo",
      author: data.author_name || "YouTube",
      authorUrl: data.author_url || "",
      thumbnailUrl: data.thumbnail_url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${id}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    };
  } catch (err) {
    return { valid: false, id, error: "Falha ao processar dados do vídeo." };
  }
}

async function searchVerifiedVideos(query, maxResults = 3, excludeIds = [], onStatus = null) {
  if (!query || typeof query !== "string" || !query.trim()) return [];
  const cleanQuery = query.trim().slice(0, 150);
  const excluded = new Set((excludeIds || []).map((id) => extractYouTubeId(id) || id));

  if (typeof onStatus === "function") {
    onStatus({ status: "searching_video", query: cleanQuery });
  }

  const candidateIds = [];

  // 1. Busca direta no YouTube (results?search_query=...)
  try {
    const directUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanQuery)}`;
    const pageRes = await fetchSafeWebPage(directUrl, 1.5 * 1024 * 1024, 7000);
    if (pageRes.ok && pageRes.html) {
      const regex = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
      let m;
      const seen = new Set(excluded);
      while ((m = regex.exec(pageRes.html)) !== null) {
        const vid = m[1];
        if (!seen.has(vid)) {
          seen.add(vid);
          candidateIds.push(vid);
          if (candidateIds.length >= maxResults * 3) break;
        }
      }
    }
  } catch {}

  // 2. Se a busca direta retornou poucos candidatos, usa DuckDuckGo
  if (candidateIds.length < maxResults) {
    try {
      const ddgResults = await performWebSearch(`${cleanQuery} site:youtube.com`, 8);
      for (const r of ddgResults) {
        const vid = extractYouTubeId(r.url);
        if (vid && !excluded.has(vid) && !candidateIds.includes(vid)) {
          candidateIds.push(vid);
        }
      }
    } catch {}
  }

  // 3. Validação individual rigorosa via oEmbed (apenas vídeos ativos, disponíveis e públicos)
  const verifiedVideos = [];
  for (const id of candidateIds) {
    if (verifiedVideos.length >= maxResults) break;
    if (typeof onStatus === "function") {
      onStatus({ status: "verifying_video", id });
    }
    const check = await verifyYouTubeVideo(id, 4000);
    if (check && check.valid) {
      verifiedVideos.push(check);
    }
  }

  return verifiedVideos;
}

// 8. Detecção de Intenção de Pesquisa Web e Vídeos na Mensagem do Aluno
function detectWebSearchIntent(userMsg) {
  if (!userMsg || typeof userMsg !== "string") return { needsSearch: false, isVideo: false, query: "" };
  const text = userMsg.trim();
  const lower = text.toLowerCase();

  const urlMatch = /(https?:\/\/[^\s]+)/i.exec(text);
  if (urlMatch) {
    const isYt = !!extractYouTubeId(urlMatch[1]);
    return { needsSearch: true, isUrl: true, isVideo: isYt, targetUrl: urlMatch[1], query: text };
  }

  // Padrões de solicitação de vídeo / vídeo-aula / YouTube
  const videoPatterns = [
    /\b(?:v[ií]deos?|videoaulas?|video-aulas?|aulas?\s+em\s+v[ií]deo|links?\s+de\s+v[ií]deo|canais?|youtube)\b/i,
    /(?:me\s+(?:indique|recomende|mande|passe|mostre|d[eê]|traga)|tem|h[aá]|indica[çc][ãa]o|sugest[ãa]o)\s+(?:de\s+)?(?:algum\s+)?(?:v[ií]deos?|aulas?\s+em\s+v[ií]deo|links?\s+de\s+v[ií]deo|no\s+youtube)/i,
    /(?:assistir|assista|ver)\s+(?:um\s+|algum\s+)?v[ií]deo/i,
  ];

  const isVideo = videoPatterns.some((p) => p.test(text));
  if (isVideo) {
    let queryTopic = text;
    const topicMatch = text.match(/(?:sobre|de|explicando|do|da|com|em)\s+([^?.!,]+)/i);
    if (topicMatch && topicMatch[1] && topicMatch[1].trim().length > 2) {
      queryTopic = topicMatch[1].trim();
    }
    return { needsSearch: true, isVideo: true, query: queryTopic };
  }

  const explicitSearchPatterns = [
    /^(?:pesquise|pesquisa|busque|busca|procure|procura|consulte|consulta|verifique|navegue|acesse)\s+(?:na\s+web|na\s+internet|no\s+google|sobre|o\s+que\s+é|como)\s+(.+)/i,
    /(?:pesquisar|buscar|procurar|consultar)\s+(?:na\s+web|na\s+internet|online)\s+(.+)/i,
    /(?:o\s+que\s+diz\s+a\s+documentação\s+(?:oficial\s+)?(?:do|de|da)\s+)(.+)/i,
    /(?:novidades\s+da\s+versão|última\s+versão\s+do|changelog\s+do)\s+(.+)/i,
  ];

  for (const p of explicitSearchPatterns) {
    const m = p.exec(text);
    if (m && m[1]) {
      return { needsSearch: true, isVideo: false, query: m[1].replace(/[?.,!]+$/, "").trim() };
    }
  }

  if (
    lower.includes("pesquise na web") ||
    lower.includes("pesquise na internet") ||
    lower.includes("busque na web") ||
    lower.includes("documentação oficial") ||
    lower.includes("última versão") ||
    lower.includes("novidades da versão")
  ) {
    return { needsSearch: true, isVideo: false, query: text };
  }

  return { needsSearch: false, isVideo: false, query: "" };
}

module.exports = {
  isPrivateIpv4,
  expandIPv6,
  isPrivateIp,
  isLinkLocalOrMetadataHost,
  ALLOWED_WEB_PORTS,
  validateSafeUrl,
  validateLlmEndpointUrl,
  fetchSafeWebPage,
  htmlToCleanMarkdown,
  htmlToAccessibilityTree,
  parseDuckDuckGoHtml,
  performWebSearch,
  fetchAndSummarizeWebSources,
  extractYouTubeId,
  verifyYouTubeVideo,
  searchVerifiedVideos,
  detectWebSearchIntent,
};
