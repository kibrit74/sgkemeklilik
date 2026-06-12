import test from "node:test";
import assert from "node:assert/strict";

import {
  createSessionToken,
  parseCookieHeader,
  verifySessionToken,
} from "../server/services/userSession.js";

const secret = "test-secret-with-enough-length";
const now = new Date("2026-05-31T09:00:00.000Z");

test("kullanici oturum tokeni imzalanir ve dogrulanir", () => {
  const token = createSessionToken(
    { id: "google-123", email: "USER@EXAMPLE.COM", name: "Test User" },
    { secret, now },
  );

  const session = verifySessionToken(token, { secret, now });

  assert.equal(session.id, "google-123");
  assert.equal(session.email, "user@example.com");
  assert.equal(session.name, "Test User");
});

test("oturum tokeni degistirilirse gecersiz sayilir", () => {
  const token = createSessionToken(
    { id: "google-123", email: "user@example.com" },
    { secret, now },
  );
  const tampered = token.replace(/.$/, token.endsWith("a") ? "b" : "a");

  assert.equal(verifySessionToken(tampered, { secret, now }), null);
});

test("cookie basligi guvenli sekilde ayrisir", () => {
  assert.deepEqual(parseCookieHeader("vesta_session=abc.def; theme=dark"), {
    vesta_session: "abc.def",
    theme: "dark",
  });
});

test("oturum gecerli Data API JWT bilgisini tasir", () => {
  const jwt = createUnsignedJwt({ exp: Math.floor(now.getTime() / 1000) + 3600 });
  const token = createSessionToken(
    { id: "google-123", email: "user@example.com", dataApiJwt: jwt },
    { secret, now },
  );

  const session = verifySessionToken(token, { secret, now });

  assert.equal(session.dataApiJwt, jwt);
});

test("suresi dolmus Data API JWT oturumdan dusurulur", () => {
  const jwt = createUnsignedJwt({ exp: Math.floor(now.getTime() / 1000) - 60 });
  const token = createSessionToken(
    { id: "google-123", email: "user@example.com", dataApiJwt: jwt },
    { secret, now },
  );

  const session = verifySessionToken(token, { secret, now });

  assert.equal(session.dataApiJwt, "");
});

function createUnsignedJwt(payload) {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" }), "utf8").toString("base64url");
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${header}.${body}.`;
}
