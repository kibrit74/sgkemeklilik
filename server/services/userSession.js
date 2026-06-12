import crypto from "node:crypto";

const SESSION_COOKIE_NAME = "vesta_session";
const DEFAULT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function createSessionToken(user, options = {}) {
  const secret = getSessionSecret(options.secret);
  const now = options.now instanceof Date ? options.now : new Date();
  const payload = {
    id: String(user.id || user.sub || "").trim(),
    email: normalizeEmail(user.email),
    name: String(user.name || "").trim(),
    avatarUrl: String(user.avatarUrl || user.picture || "").trim(),
    iat: now.toISOString(),
    exp: new Date(now.getTime() + (options.maxAgeMs || DEFAULT_MAX_AGE_MS)).toISOString(),
  };
  const dataApiJwt = String(user.dataApiJwt || "").trim();
  const dataApiJwtExpiresAt = user.dataApiJwtExpiresAt || getJwtExpiresAt(dataApiJwt);
  if (dataApiJwt && dataApiJwtExpiresAt) {
    payload.dataApiJwt = dataApiJwt;
    payload.dataApiJwtExpiresAt = dataApiJwtExpiresAt;
  }

  if (!payload.id || !payload.email) {
    throw new Error("Oturum oluşturmak için kullanıcı kimliği ve e-posta gereklidir.");
  }

  const body = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(body, secret);
  return `${body}.${signature}`;
}

export function verifySessionToken(token, options = {}) {
  const secret = getSessionSecret(options.secret);
  const now = options.now instanceof Date ? options.now : new Date();
  const [body, signature] = String(token || "").split(".");

  if (!body || !signature) return null;

  const expected = sign(body, secret);
  if (!safeEqual(signature, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload?.id || !payload?.email || !payload?.exp) return null;
    if (new Date(payload.exp).getTime() <= now.getTime()) return null;

    return {
      id: String(payload.id),
      email: normalizeEmail(payload.email),
      name: String(payload.name || ""),
      avatarUrl: String(payload.avatarUrl || ""),
      expiresAt: payload.exp,
      dataApiJwt: isFutureDate(payload.dataApiJwtExpiresAt, now) ? String(payload.dataApiJwt || "") : "",
      dataApiJwtExpiresAt: isFutureDate(payload.dataApiJwtExpiresAt, now) ? payload.dataApiJwtExpiresAt : "",
    };
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader = "") {
  return String(cookieHeader)
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce((cookies, part) => {
      const separatorIndex = part.indexOf("=");
      if (separatorIndex === -1) return cookies;
      const key = decodeURIComponent(part.slice(0, separatorIndex).trim());
      const value = decodeURIComponent(part.slice(separatorIndex + 1).trim());
      cookies[key] = value;
      return cookies;
    }, {});
}

export function readSessionFromRequest(request, options = {}) {
  const cookies = parseCookieHeader(request.headers?.cookie || "");
  return verifySessionToken(cookies[SESSION_COOKIE_NAME], options);
}

export function setSessionCookie(response, user, options = {}) {
  const maxAgeMs = options.maxAgeMs || DEFAULT_MAX_AGE_MS;
  const token = createSessionToken(user, { ...options, maxAgeMs });
  response.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: maxAgeMs,
    path: "/",
  });
  return token;
}

export function clearSessionCookie(response) {
  response.cookie(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
    path: "/",
  });
}

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function base64UrlEncode(value) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function sign(value, secret) {
  return crypto.createHmac("sha256", secret).update(value).digest("base64url");
}

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(String(left));
  const rightBuffer = Buffer.from(String(right));
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function getSessionSecret(secret = process.env.SESSION_SECRET) {
  const value = String(secret || "").trim();
  if (!value || value === "change-me") {
    return "vesta-local-development-session-secret";
  }
  return value;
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

function isFutureDate(value, now) {
  const time = new Date(value || 0).getTime();
  return Number.isFinite(time) && time > now.getTime();
}
