import express from "express";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { loadLocalEnv, getPortFromUrl } from "./lib/env.js";

// Middlewares
import corsMiddleware from "./middleware/cors.js";
import securityHeadersMiddleware from "./middleware/securityHeaders.js";
import createRateLimiter from "./middleware/rateLimiter.js";
import errorHandlerMiddleware from "./middleware/errorHandler.js";

// Routes
import authRouter from "./routes/auth.js";
import retirementRouter from "./routes/retirement.js";
import paymentRouter from "./routes/payment.js";
import documentsRouter, { cleanupExpiredUploads } from "./routes/documents.js";
import chatRouter from "./routes/chat.js";
import reportsRouter from "./routes/reports.js";
import fixturesRouter from "./routes/fixtures.js";
import accountRouter from "./routes/account.js";
import applicationsRouter from "./routes/applications.js";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const rootDir = resolve(__dirname, "..");
const envPath = join(rootDir, ".env");

loadLocalEnv(envPath);

const port = Number(process.env.PORT || getPortFromUrl(process.env.APP_URL) || 3001);

const app = express();

// B2 & I1: Güvenlik ve CORS başlıkları zincirin en başında yer almalı
app.use(corsMiddleware);
app.use(securityHeadersMiddleware);

// DoS saldırılarını ve payload şişirmelerini engellemek için limit belirle
app.use(express.json({ limit: "1mb" }));

// B1: Rate Limit tanımları
const generalRateLimiter = createRateLimiter({ windowMs: 60000, maxRequests: 30 });
const chatRateLimiter = createRateLimiter({ 
  windowMs: 60000, 
  maxRequests: 5, 
  message: "Sohbet için dakikalık istek limitinizi aştınız. Lütfen biraz bekleyin." 
});
const uploadRateLimiter = createRateLimiter({ 
  windowMs: 60000, 
  maxRequests: 10, 
  message: "Belge yükleme limitinizi aştınız. Lütfen biraz bekleyin." 
});

// Endpoint'lere göre rate limitlerin uygulanması
app.use("/api/chat", chatRateLimiter);
app.use("/api/documents", uploadRateLimiter);
app.use("/api", generalRateLimiter);

// B11: Route modüllerinin bağlanması
app.use("/auth", authRouter);
app.use("/api", retirementRouter);
app.use("/api", paymentRouter);
app.use("/api", documentsRouter);
app.use("/api", chatRouter);
app.use("/api", reportsRouter);
app.use("/api", fixturesRouter);
app.use("/api", accountRouter);
app.use("/api", applicationsRouter);

// GET /api/health
app.get("/api/health", (_request, response) => {
  response.json({ ok: true, service: "SGK Asistan API" });
});

// Statik React build dosyalarını servis et (varsa)
const distDir = join(rootDir, "dist");
if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/.*/, (_request, response) => {
    response.sendFile(join(distDir, "index.html"));
  });
}

// B8: Global hata yakalama middleware'i (zincirin en sonunda olmalıdır)
app.use(errorHandlerMiddleware);

// Geçici dosyaların temizlik periyodu (15 dakikada bir)
setInterval(cleanupExpiredUploads, 15 * 60 * 1000).unref();

const server = app.listen(port, "127.0.0.1", () => {
  if (server.listening) {
    console.log(`SGK Asistan API http://127.0.0.1:${port}`);
  }
});

server.ref();

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${port} zaten kullanımda. Eski backend sürecini kapatıp tekrar deneyin.`);
  } else {
    console.error(error);
  }
  process.exitCode = 1;
});

// I3: Graceful shutdown (Kibar kapatma) mekanizması
function gracefulShutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(() => {
    console.log("Server closed successfully.");
    process.exit(0);
  });
  
  // 10 saniye içinde kapanmazsa zorla çık
  setTimeout(() => {
    console.error("Force exiting because server shutdown timed out.");
    process.exit(1);
  }, 10000).unref();
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
