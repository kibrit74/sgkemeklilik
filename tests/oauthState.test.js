import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createOAuthState, verifyOAuthState } from "../server/routes/auth.js";

const secret = "oauth-test-secret";
const now = new Date("2026-05-31T10:00:00.000Z");
const authRouteSource = readFileSync("server/routes/auth.js", "utf8");

test("OAuth state cookie olmadan da imza ile dogrulanir", () => {
  const state = createOAuthState({ nonce: "abc123", createdAt: now.toISOString() }, { secret });

  const payload = verifyOAuthState(state, { secret, now });

  assert.equal(payload.nonce, "abc123");
});

test("OAuth state degistirilirse gecersiz olur", () => {
  const state = createOAuthState({ nonce: "abc123", createdAt: now.toISOString() }, { secret });
  const tampered = state.replace(/.$/, state.endsWith("a") ? "b" : "a");

  assert.equal(verifyOAuthState(tampered, { secret, now }), null);
});

test("gecersiz OAuth state eski callback'i 403 yerine yeni girise yonlendirir", () => {
  assert.match(authRouteSource, /res\.clearCookie\("oauth_state"/);
  assert.match(authRouteSource, /res\.redirect\(303,\s*"\/auth\/google\?fresh=1"\)/);
});
