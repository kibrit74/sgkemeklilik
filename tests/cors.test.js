import test from "node:test";
import assert from "node:assert/strict";

import corsMiddleware, { buildAllowedOrigins } from "../server/middleware/cors.js";

test("CORS allowlist APP_URL localhost iken 127.0.0.1 esini de kabul eder", () => {
  const origins = buildAllowedOrigins("http://localhost:8200");

  assert.ok(origins.includes("http://localhost:8200"));
  assert.ok(origins.includes("http://127.0.0.1:8200"));
});

test("CORS ayni hosttan gelen asset isteklerini bloklamaz", () => {
  const headers = {};
  const request = {
    method: "GET",
    headers: {
      origin: "http://127.0.0.1:8200",
      host: "127.0.0.1:8200",
    },
  };
  const response = {
    setHeader(key, value) {
      headers[key] = value;
    },
    status() {
      throw new Error("Ayni origin istegi bloklanmamali.");
    },
  };
  let nextCalled = false;

  corsMiddleware(request, response, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(headers["Access-Control-Allow-Origin"], "http://127.0.0.1:8200");
});
