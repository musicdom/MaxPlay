import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const match = html.match(/function safeGiftShareUrl\([\s\S]*?\n\}/);
if (!match) throw new Error("safeGiftShareUrl helper was not found");

const base = "https://musicdom.github.io/MaxPlay/";
const origin = new URL(base).origin;
const safeGiftShareUrl = new Script(`${match[0]}\nsafeGiftShareUrl;`, {
  filename: "index.html:safeGiftShareUrl"
}).runInNewContext({
  URL,
  window: { location: { href: base, origin } }
});

const giftId = "123e4567-e89b-12d3-a456-426614174000";
const expected = new URL("?gift=" + giftId, base).toString();
const sameOrigin = "https://musicdom.github.io/MaxPlay/?gift=" + giftId;

const checks = [
  ["accept same-origin HTTPS gift URL", safeGiftShareUrl(sameOrigin, giftId) === sameOrigin],
  ["accept relative same-origin gift URL", safeGiftShareUrl("?gift=" + giftId, giftId) === expected],
  ["use local fallback for an empty server URL", safeGiftShareUrl("", giftId) === expected],
  ["reject javascript URLs", safeGiftShareUrl("javascript:alert(1)", giftId) === expected],
  ["reject data URLs", safeGiftShareUrl("data:text/html,unsafe", giftId) === expected],
  ["reject external HTTPS redirects", safeGiftShareUrl("https://evil.example/?gift=" + giftId, giftId) === expected],
  ["reject URL credentials", safeGiftShareUrl("https://user:pass@musicdom.github.io/MaxPlay/?gift=" + giftId, giftId) === expected],
  ["reject links for a different gift", safeGiftShareUrl("https://musicdom.github.io/MaxPlay/?gift=00000000-0000-0000-0000-000000000000", giftId) === expected],
  ["reject malformed gift IDs", safeGiftShareUrl(sameOrigin, "not-a-uuid") === null]
];

for (const [name, passed] of checks) {
  console.log(`${passed ? "OK" : "FAIL"}: ${name}`);
}
const failed = checks.filter(([, passed]) => !passed);
if (failed.length) process.exitCode = 1;
else console.log("Gift share URL safety checks passed.");
