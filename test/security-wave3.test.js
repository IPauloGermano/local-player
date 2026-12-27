const test = require("node:test");
const assert = require("node:assert/strict");

const { applyAiPatch, defaultAiConfig } = require("../server/ai/config");
const {
  isPrivateIp,
  isLinkLocalOrMetadataHost,
  validateLlmEndpointUrl,
  htmlToCleanMarkdown,
  parseDuckDuckGoHtml,
} = require("../server/services/web-search");
const { extractAndParseJson } = require("../server/ai/study");

test("applyAiPatch clears saved apiKey when baseUrl origin changes without new apiKey", () => {
  const cfg = defaultAiConfig();
  cfg.llm.providers.push({
    id: "p1",
    type: "openai-compatible",
    name: "Test",
    baseUrl: "https://api.example.com/v1",
    apiKey: "sk-original-secret",
    defaultModel: "m1",
  });
  const updated = applyAiPatch(cfg, {
    llm: { providers: [{ id: "p1", baseUrl: "https://evil.example.net/v1" }] },
  });
  assert.equal(updated.llm.providers[0].apiKey, "");

  // Same origin path change keeps key
  const sameOrigin = applyAiPatch(cfg, {
    llm: { providers: [{ id: "p1", baseUrl: "https://api.example.com/v2" }] },
  });
  assert.equal(sameOrigin.llm.providers[0].apiKey, "sk-original-secret");
});

test("SSRF validators block trailing dots and NAT64/Teredo/IPv4-translated metadata encodings", async () => {
  assert.equal(isLinkLocalOrMetadataHost("metadata.google.internal."), true);
  assert.equal(isLinkLocalOrMetadataHost("metadata.goog."), true);
  assert.equal(isLinkLocalOrMetadataHost("64:ff9b::169.254.169.254"), true);
  assert.equal(isLinkLocalOrMetadataHost("2001:0000:4136:e378:8000:63bf:3fff:fdd2"), true);
  assert.equal(isLinkLocalOrMetadataHost("::ffff:0:169.254.169.254"), true);
  assert.equal(isLinkLocalOrMetadataHost("100.100.100.200"), true);
  assert.equal(isPrivateIp("64:ff9b::127.0.0.1"), true);
  assert.equal(isPrivateIp("2001:0000::1"), true);

  const r = await validateLlmEndpointUrl("http://metadata.google.internal./computeMetadata/v1/");
  assert.equal(r.ok, false);
});

test("HTML parsers and extractAndParseJson handle pathological inputs fast", () => {
  const start = Date.now();
  htmlToCleanMarkdown("<a " + "x=1 ".repeat(1000) + ">text");
  parseDuckDuckGoHtml('<div class="result results_links">'.repeat(200) + "junk");
  extractAndParseJson("```json\n" + " ".repeat(5000) + '{"a":1}' + " ".repeat(5000));
  assert.ok(Date.now() - start < 2000);
  assert.deepEqual(extractAndParseJson('```json\n{"ok":true}\n```'), { ok: true });
});
