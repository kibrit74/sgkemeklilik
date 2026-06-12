import { Router } from "express";
import { calculateRetirementReadiness } from "../../src/lib/retirementCalculator.js";
import { buildMevzuatContext } from "../services/mevzuatContext.js";
import { buildAnalysisPrompt } from "../services/analysisPrompt.js";
import { renderSampleReport } from "../services/reportRenderer.js";
import { createConfiguredModelClient, enrichProfileFromDocumentSummary, runSgkAnalysis } from "../services/llmAnalysis.js";
import { createReportRecord, persistReportRecord, renderAnalysisMarkdown } from "../services/reportStore.js";
import { readSessionFromRequest } from "../services/userSession.js";
import { validateBody } from "../middleware/inputValidator.js";
import { uploadedDocuments } from "../lib/state.js";

const router = Router();

const calculateSchema = {
  gender: {
    required: true,
    type: "string",
    validate: (val) => ["Kadin", "Erkek"].includes(val),
    message: "Cinsiyet 'Kadin' veya 'Erkek' olmalıdır.",
  },
  birthDate: {
    required: true,
    type: "string",
    validate: (val) => /^\d{4}-\d{2}-\d{2}$/.test(val),
    message: "Doğum tarihi YYYY-MM-DD formatında olmalıdır.",
  },
  firstInsuranceDate: {
    required: true,
    type: "string",
    validate: (val) => /^\d{4}-\d{2}-\d{2}$/.test(val),
    message: "İlk sigortalılık tarihi YYYY-MM-DD formatında olmalıdır.",
  },
  totalPrimDays: {
    required: true,
    validate: (val) => !isNaN(Number(val)) && Number(val) >= 0,
    message: "Toplam prim gün sayısı negatif olmayan geçerli bir sayı olmalıdır.",
  },
  disabilityRatio: {
    required: false,
    validate: (val) => !isNaN(Number(val)) && Number(val) >= 0 && Number(val) <= 100,
    message: "Engellilik oranı 0 ile 100 arasında bir sayı olmalıdır.",
  },
};

router.post("/retirement/calculate", validateBody(calculateSchema), (req, res) => {
  res.json(calculateRetirementReadiness(req.body));
});

router.post("/analysis/start", async (req, res, next) => {
  try {
    const uploadToken = readUploadToken(req.body);
    const documents = uploadToken ? uploadedDocuments.get(uploadToken) || [] : [];
    const profile = enrichProfileFromDocumentSummary(withUploadedDocumentSummary(req.body, documents));
    const mevzuatContext = buildMevzuatContext(profile);
    const prompt = buildAnalysisPrompt({
      serviceType: profile.serviceType || "ENGELLİ EMEKLİLİK ANALİZİ",
      documentText: profile.documentSummary || documents.map((document) => document.originalName).join("\n"),
      retrievedLawText: mevzuatContext.text,
    });
    const report = renderSampleReport({
      serviceType: profile.serviceType,
      fileNames: documents.map((document) => document.originalName),
    });
    const user = readSessionFromRequest(req);
    const ownerId = user?.id || profile.ownerId || profile.userId;
    const ownerEmail = user?.email || profile.ownerEmail || profile.userId;
    const { token, accessKey, createdAt } = createReportRecord({
      title: profile.serviceType || "Vesta Ön Değerlendirme Raporu",
      report,
      ownerId,
      ownerEmail,
      serviceType: profile.serviceType,
    });
    await persistReportRecord({
      token,
      accessKey,
      createdAt,
      title: profile.serviceType || "Vesta Ön Değerlendirme Raporu",
      report,
      ownerId,
      ownerEmail,
      serviceType: profile.serviceType,
      summary: "Ön analiz raporu oluşturuldu.",
      dataApiJwt: user?.dataApiJwt,
    });

    res.json({
      ok: true,
      token,
      accessKey,
      createdAt,
      report,
      sources: mevzuatContext.sources,
      promptPreview: prompt.slice(0, 240),
    });
  } catch (error) {
    next(error);
  }
});

router.post("/llm/analyze", async (req, res, next) => {
  const modelClient = createConfiguredModelClient();
  const uploadToken = readUploadToken(req.body);
  const documents = uploadToken ? uploadedDocuments.get(uploadToken) || [] : [];
  const profile = enrichProfileFromDocumentSummary(withUploadedDocumentSummary(req.body, documents));

  if (!modelClient) {
    sendModelUnavailable(res);
    return;
  }

  try {
    const result = await runSgkAnalysis({
      profile,
      modelClient,
    });
    const report = renderAnalysisMarkdown({ result, profile });
    const user = readSessionFromRequest(req);
    const ownerId = user?.id || profile.ownerId || profile.userId;
    const ownerEmail = user?.email || profile.ownerEmail || profile.userId;
    const { token, accessKey, createdAt } = createReportRecord({
      title: profile.serviceType || "Vesta Ön Değerlendirme Raporu",
      report,
      ownerId,
      ownerEmail,
      serviceType: profile.serviceType,
      summary: result.summary,
      status: result.status || "ready",
      dataApiJwt: user?.dataApiJwt,
    });
    await persistReportRecord({
      token,
      accessKey,
      createdAt,
      title: profile.serviceType || "Vesta Ön Değerlendirme Raporu",
      report,
      ownerId,
      ownerEmail,
      serviceType: profile.serviceType,
      summary: result.summary,
      status: result.status || "ready",
      dataApiJwt: user?.dataApiJwt,
    });

    res.json({ ...result, token, accessKey, createdAt, report, serviceType: profile.serviceType, gender: profile.gender });
  } catch (error) {
    logModelAnalysisFailure(error);
    sendModelUnavailable(res);
  }
});

function readUploadToken(body) {
  const token = String(body.uploadToken || "").trim();
  return token.startsWith("upload_") ? token : "";
}

function withUploadedDocumentSummary(profile, documents) {
  if (!documents.length) return profile;

  const uploadedSummaries = documents
    .map((document) => document.summary || document.originalName)
    .filter(Boolean)
    .join("\n");
  const currentSummary = String(profile.documentSummary || "").trim();
  const uploadSummary = `Yüklenen belgeler:\n${uploadedSummaries}`;

  return {
    ...profile,
    documentSummary: currentSummary.includes(uploadSummary)
      ? currentSummary
      : [currentSummary, uploadSummary].filter(Boolean).join("\n\n"),
    uploadedDocuments: documents.map(({ id, originalName, uploadedAt, summary }) => ({
      id,
      originalName,
      uploadedAt,
      summary,
    })),
  };
}

function formatModelUnavailableMessage() {
  return "Analiz şu anda başlatılamıyor. Lütfen birkaç dakika sonra tekrar deneyin; sorun devam ederse destek ekibine bildirin.";
}

function sendModelUnavailable(res) {
  res.json({
    ok: false,
    status: "model_unavailable",
    retryable: true,
    error: formatModelUnavailableMessage(),
  });
}

function logModelAnalysisFailure(error) {
  console.warn(`Model analizi tamamlanamadı: ${summarizeModelAnalysisError(error)}`);
}

function summarizeModelAnalysisError(error) {
  const message = error instanceof Error ? error.message : String(error || "");

  if (/aiplatform\.endpoints\.predict|PERMISSION_DENIED|yetki|403/i.test(message)) {
    return [
      "Google Vertex AI yetkisi eksik.",
      "Hedef projede çağrıyı yapan kullanıcıya veya servis hesabına roles/aiplatform.user rolü verilmelidir.",
      "Vertex AI başarısız olursa yapılandırılmış sıradaki model sağlayıcısı denenir.",
    ].join(" ");
  }

  if (/GOOGLE_REFRESH_TOKEN|GOOGLE_ACCESS_TOKEN|servis hesabı|credential/i.test(message)) {
    return "Google kimlik bilgileri eksik veya geçersiz. .env ve OAuth refresh token yapılandırmasını kontrol edin.";
  }

  return "Model sağlayıcısı yanıt vermedi. Model yapılandırmasını ve sağlayıcı erişim izinlerini kontrol edin.";
}

export default router;
