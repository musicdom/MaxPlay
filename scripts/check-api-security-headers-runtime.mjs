import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Module = require("node:module");
const originalLoad = Module._load;

// The tested routes are deliberately dependency-free. Stub Redis so this
// regression test can execute in CI without installing production packages.
Module._load = function (request, parent, isMain) {
  if (request === "redis") {
    return { createClient() { throw new Error("Redis must not be used by this test"); } };
  }
  return originalLoad.call(this, request, parent, isMain);
};

let handler;
try {
  ({ handler } = require("../handler.cjs"));
} finally {
  Module._load = originalLoad;
}

process.env.ALLOWED_ORIGIN = "https://musicdom.github.io";

const expected = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "https://musicdom.github.io",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

for (const { event, expectedStatus } of [
  { event: { httpMethod: "OPTIONS", path: "/api/config" }, expectedStatus: 204 },
  { event: { httpMethod: "GET", path: "/api/config" }, expectedStatus: 200 },
  { event: { httpMethod: "GET", path: "/api/route-that-does-not-exist" }, expectedStatus: 404 },
  // Empty form data has no fields, so parseBody correctly rejects it as malformed input.
  { event: { httpMethod: "POST", path: "/api/consent/status", body: "&&" }, expectedStatus: 400 }
]) {
  const result = await handler(event);
  assert.equal(result.statusCode, expectedStatus);
  for (const [name, value] of Object.entries(expected)) {
    assert.equal(result.headers[name], value, event.httpMethod + " response must include " + name);
  }
  assert.equal(result.headers["Content-Type"], "application/json; charset=utf-8");
}
console.log("Runtime API security header checks passed for OPTIONS, GET 200, GET 404, and POST 400");
