import { Router } from "express";
import crypto from "node:crypto";
import {
  clearSessionCookie,
  parseCookieHeader,
  readSessionFromRequest,
  setSessionCookie,
} from "../services/userSession.js";
import { upsertUserProfile } from "../services/reportStore.js";

const router = Router();
const SESSION_COOKIE_NAME = "vesta_session";
const OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

router.get("/google", (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const callbackUrl = process.env.GOOGLE_CALLBACK_URL || `${process.env.APP_URL}/auth/google/callback`;

  if (!clientId || !callbackUrl || clientId === "your-google-client-id") {
    res.status(500).send("Google OAuth yapılandırması eksik.");
    return;
  }

  const state = createOAuthState({
    nonce: crypto.randomBytes(16).toString("hex"),
    createdAt: new Date().toISOString(),
  });
  res.cookie("oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: OAUTH_STATE_MAX_AGE_MS,
    path: "/",
  });

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", callbackUrl);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile https://www.googleapis.com/auth/generative-language.retriever");
  authUrl.searchParams.set("prompt", "select_account");
  authUrl.searchParams.set("state", state);

  res.redirect(authUrl.toString());
});

router.get("/google/callback", async (req, res, next) => {
  const code = String(req.query.code || "");
  const state = String(req.query.state || "");
  const cookies = parseCookieHeader(req.headers.cookie || "");

  const signedState = verifyOAuthState(state);
  const cookieMatches = Boolean(cookies.oauth_state && state === cookies.oauth_state);
  if (!state || (!cookieMatches && !signedState)) {
    res.clearCookie("oauth_state", { path: "/" });
    res.redirect(303, "/auth/google?fresh=1");
    return;
  }

  if (!code) {
    res.status(400).send("Google OAuth kodu alınamadı.");
    return;
  }

  try {
    const callbackUrl = process.env.GOOGLE_CALLBACK_URL || `${process.env.APP_URL}/auth/google/callback`;
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID || "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
        redirect_uri: callbackUrl,
        grant_type: "authorization_code",
      }),
    });
    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenData.access_token) {
      res.status(502).send("Google oturumu doğrulanamadı.");
      return;
    }

    const profile = await readGoogleProfile(tokenData.access_token);
    const user = {
      id: profile.sub,
      email: profile.email,
      name: profile.name || profile.email,
      avatarUrl: profile.picture || "",
      dataApiJwt: tokenData.id_token || "",
      dataApiJwtExpiresAt: getJwtExpiresAt(tokenData.id_token),
    };

    setSessionCookie(res, user);
    res.clearCookie("oauth_state", { path: "/" });
    await upsertUserProfile(user, { dataApiJwt: user.dataApiJwt });
    res.redirect(getDashboardRedirectUrl());
  } catch (error) {
    next(error);
  }
});

router.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
  res.json({ ok: true });
});

router.get("/session", (req, res) => {
  const user = readSessionFromRequest(req);
  res.json({ user });
});

async function readGoogleProfile(accessToken) {
  const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const profile = await response.json();

  if (!response.ok || !profile.sub || !profile.email) {
    throw new Error("Google profil bilgileri alınamadı.");
  }

  return profile;
}

export function createOAuthState(payload = {}, options = {}) {
  const secret = getOAuthSecret(options.secret);
  const body = Buffer.from(JSON.stringify({
    nonce: String(payload.nonce || crypto.randomBytes(16).toString("hex")),
    createdAt: payload.createdAt || new Date().toISOString(),
  }), "utf8").toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function verifyOAuthState(state, options = {}) {
  const secret = getOAuthSecret(options.secret);
  const now = options.now instanceof Date ? options.now : new Date();
  const [body, signature] = String(state || "").split(".");
  if (!body || !signature) return null;

  const expected = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  if (!safeEqual(signature, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    const createdAt = new Date(payload.createdAt).getTime();
    if (!payload.nonce || !Number.isFinite(createdAt)) return null;
    if (now.getTime() - createdAt > OAUTH_STATE_MAX_AGE_MS) return null;
    return payload;
  } catch {
    return null;
  }
}

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(String(left));
  const rightBuffer = Buffer.from(String(right));
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function getOAuthSecret(secret = process.env.SESSION_SECRET) {
  const value = String(secret || "").trim();
  return value && value !== "change-me" ? value : "vesta-local-oauth-state-secret";
}

function getDashboardRedirectUrl() {
  const frontendUrl = String(process.env.FRONTEND_URL || "").trim();
  if (!frontendUrl) return "/dashboard";
  return new URL("/dashboard", frontendUrl).toString();
}

function getJwtExpiresAt(jwt) {
  const [, body] = String(jwt || "").split(".");
  if (!body) return "";

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return Number.isFinite(payload.exp) ? new Date(payload.exp * 1000).toISOString() : "";
  } catch {
    return "";
  }
}

export default router;
