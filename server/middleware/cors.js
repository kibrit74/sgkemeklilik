export default function corsMiddleware(req, res, next) {
  const allowedOrigins = buildAllowedOrigins(process.env.APP_URL);

  const origin = req.headers.origin;
  if (origin) {
    if (allowedOrigins.includes(origin) || isSameOriginRequest(origin, req.headers.host)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
    } else {
      // Return 403 Forbidden for disallowed origins in API calls
      res.status(403).json({ error: "CORS error: Origin not allowed." });
      return;
    }
  }

  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-shopier-signature, x-requested-with");
  res.setHeader("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
}

export function buildAllowedOrigins(appUrl) {
  const origins = new Set([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
  ]);

  addOriginPair(origins, appUrl);
  return Array.from(origins).filter(Boolean);
}

function addOriginPair(origins, rawUrl) {
  if (!rawUrl) return;
  try {
    const url = new URL(rawUrl);
    origins.add(url.origin);
    if (url.hostname === "localhost") {
      url.hostname = "127.0.0.1";
      origins.add(url.origin);
    } else if (url.hostname === "127.0.0.1") {
      url.hostname = "localhost";
      origins.add(url.origin);
    }
  } catch {
    origins.add(String(rawUrl));
  }
}

function isSameOriginRequest(origin, host) {
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
