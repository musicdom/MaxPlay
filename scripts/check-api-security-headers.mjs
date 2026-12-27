import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../handler.cjs", import.meta.url), "utf8");
const start = source.indexOf("function response(statusCode, payload) {");
assert.notEqual(start, -1, "API response helper must exist");
const end = source.indexOf("\nfunction getQueryParameters", start);
assert.notEqual(end, -1, "API response helper boundary must exist");
const helper = source.slice(start, end);
for (const [header, value] of [
  ["X-Content-Type-Options", "nosniff"],
  ["X-Frame-Options", "DENY"],
  ["Referrer-Policy", "no-referrer"],
  ["Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"],
  ["Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()"]
]) {
  assert.ok(helper.includes(JSON.stringify(header) + ": " + JSON.stringify(value)), "Missing or changed API security header: " + header);
}
assert.ok(helper.includes('"Cache-Control": "no-store"'), "Sensitive API responses must remain non-cacheable");
console.log("API security response header checks passed");
