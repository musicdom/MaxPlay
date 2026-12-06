import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { handler } = require("../handler.cjs");
process.env.ALLOWED_ORIGIN = "https://musicdom.github.io";

const expected = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "https://musicdom.github.io"
};

for (const event of [
  { httpMethod: "OPTIONS", path: "/api/config" },
  { httpMethod: "GET", path: "/api/config" }
]) {
  const result = await handler(event);
  assert.equal(result.statusCode, event.httpMethod === "OPTIONS" ? 204 : 200);
  for (const [name, value] of Object.entries(expected)) {
    assert.equal(result.headers[name], value, event.httpMethod + " response must include " + name);
  }
  assert.equal(result.headers["Content-Type"], "application/json; charset=utf-8");
}
console.log("Runtime API security header checks passed for OPTIONS and GET /api/config");
