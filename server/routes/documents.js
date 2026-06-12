import { Router } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getExpiredDocumentIds } from "../services/documentRetention.js";
import { summarizeUploadedDocument } from "../services/documentTextExtractor.js";
import { uploadedDocuments } from "../lib/state.js";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const rootDir = resolve(__dirname, "../..");
const uploadDir = join(rootDir, ".tmp", "uploads");

if (!existsSync(uploadDir)) {
  mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 4,
  },
  fileFilter(_request, file, callback) {
    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    callback(null, allowed.includes(file.mimetype));
  },
});

const router = Router();

router.post("/documents", upload.array("documents", 4), (req, res, next) => {
  try {
    const token = `upload_${randomUUID()}`;
    const documents = (req.files || []).map((file) => ({
      id: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path,
      summary: summarizeUploadedDocument(file),
      uploadedAt: new Date().toISOString(),
    }));

    if (documents.length === 0) {
      res.status(400).json({ error: "En az bir PDF, JPG veya PNG belge yüklenmelidir." });
      return;
    }

    uploadedDocuments.set(token, documents);
    res.json({
      ok: true,
      token,
      documents: documents.map(({ id, originalName, summary }) => ({ id, originalName, summary })),
    });
  } catch (error) {
    next(error);
  }
});

router.post("/documents/cleanup", (req, res, next) => {
  try {
    const authHeader = req.get("Authorization");
    const adminToken = process.env.CLEANUP_TOKEN;

    if (!adminToken) {
      res.status(503).json({ error: "Cleanup token yapılandırılmadı." });
      return;
    }

    if (!authHeader || authHeader !== `Bearer ${adminToken}`) {
      res.status(403).json({ error: "Yetkisiz erişim. Cleanup işlemi için geçerli Authorization token gereklidir." });
      return;
    }

    res.json({ deleted: cleanupExpiredUploads() });
  } catch (error) {
    next(error);
  }
});

export function cleanupExpiredUploads() {
  if (!existsSync(uploadDir)) return [];
  const documents = [];

  for (const document of readdirSync(uploadDir)) {
    const path = join(uploadDir, document);
    const stats = statSync(path);
    documents.push({ id: document, path, uploadedAt: stats.mtime.toISOString() });
  }

  const expiredIds = getExpiredDocumentIds(documents);
  for (const expiredId of expiredIds) {
    const path = join(uploadDir, expiredId);
    if (existsSync(path)) {
      unlinkSync(path);
    }
  }

  return expiredIds;
}

export default router;
