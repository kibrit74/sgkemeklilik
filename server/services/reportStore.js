import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { reports } from "../lib/state.js";
import { createNeonDataApiClient } from "./neonDataApi.js";
import { cleanReportSources } from "./reportFormatting.js";
import { normalizeEmail } from "./userSession.js";

const revisionRequests = new Map();

export function createReportRecord({
  title = "Vesta Ön Değerlendirme Raporu",
  report,
  ownerId = "",
  ownerEmail = "",
  serviceType = "",
  summary = "",
  status = "ready",
} = {}) {
  const token = `rpt_${randomUUID()}`;
  const accessKey = randomBytes(32).toString("base64url");
  const createdAt = new Date().toISOString();
  const normalizedOwnerEmail = normalizeEmail(ownerEmail || ownerId);

  reports.set(token, {
    title,
    report: String(report || ""),
    ownerId: String(ownerId || normalizedOwnerEmail || ""),
    ownerEmail: normalizedOwnerEmail,
    serviceType: serviceType || title,
    summary: String(summary || ""),
    status,
    accessKey,
    createdAt,
  });

  return { token, accessKey, createdAt };
}

export async function persistReportRecord({
  token,
  accessKey,
  createdAt,
  title,
  report,
  ownerId = "",
  ownerEmail = "",
  serviceType = "",
  summary = "",
  status = "ready",
  dataApiJwt = "",
}) {
  const client = createNeonDataApiClient({ jwt: dataApiJwt });
  if (!client.isConfigured) return { persisted: false, reason: "not_configured" };

  try {
    await client.createReport({
      token,
      accessKey,
      createdAt,
      title,
      report,
      ownerId,
      ownerEmail,
      serviceType,
      summary,
      status,
    });
    return { persisted: true };
  } catch (error) {
    console.warn("Neon rapor kaydı yapılamadı:", error.message);
    return { persisted: false, reason: error.message };
  }
}

export async function upsertUserProfile(user, options = {}) {
  const client = createNeonDataApiClient({ jwt: options.dataApiJwt || user.dataApiJwt });
  if (!client.isConfigured) return { persisted: false, reason: "not_configured" };

  try {
    await client.upsertUser(user);
    return { persisted: true };
  } catch (error) {
    console.warn("Neon kullanıcı profili kaydı yapılamadı:", error.message);
    return { persisted: false, reason: error.message };
  }
}

export async function listReportRecordsForOwner(ownerEmail, options = {}) {
  const normalizedOwnerEmail = normalizeEmail(ownerEmail);
  const memoryRows = Array.from(reports.entries())
    .filter(([, report]) => normalizeEmail(report.ownerEmail || report.ownerId) === normalizedOwnerEmail)
    .map(([token, report]) => toReportRow({ token, ...report }));

  const client = createNeonDataApiClient({ jwt: options.dataApiJwt });
  if (!client.isConfigured) return sortReports(memoryRows);

  try {
    const rows = await client.listReportsForUser({ ownerEmail: normalizedOwnerEmail });
    const mappedRows = rows.map(fromNeonReportRow);
    const merged = new Map();
    [...memoryRows, ...mappedRows].forEach((row) => merged.set(row.token, row));
    return sortReports(Array.from(merged.values()));
  } catch (error) {
    console.warn("Neon rapor listesi alınamadı:", error.message);
    return sortReports(memoryRows);
  }
}

export async function updateReportText(token, newReportText, dataApiJwt = "") {
  const memoryRecord = reports.get(token);
  if (memoryRecord) {
    memoryRecord.report = newReportText;
    await persistReportRecord({ ...memoryRecord, token, dataApiJwt });
    return true;
  }
  return false;
}

export async function getReportRecord(token, options = {}) {
  const memoryRecord = reports.get(token);
  if (memoryRecord) return toReportRow({ token, ...memoryRecord });

  const client = createNeonDataApiClient({ jwt: options.dataApiJwt });
  if (!client.isConfigured) return null;

  try {
    const row = await client.getReportByToken({ token });
    return row ? fromNeonReportRow(row) : null;
  } catch (error) {
    console.warn("Neon rapor kaydı alınamadı:", error.message);
    return null;
  }
}

export async function createRevisionRequest({ reportToken, ownerEmail, message, dataApiJwt = "" }) {
  const request = {
    id: `rev_${randomUUID()}`,
    reportToken,
    ownerEmail: normalizeEmail(ownerEmail),
    message: String(message || "").trim().slice(0, 4000),
    status: "new",
    createdAt: new Date().toISOString(),
  };
  revisionRequests.set(request.id, request);

  const client = createNeonDataApiClient({ jwt: dataApiJwt });
  if (client.isConfigured) {
    try {
      await client.createRevisionRequest({
        reportToken,
        ownerEmail: request.ownerEmail,
        message: request.message,
      });
    } catch (error) {
      console.warn("Neon revizyon talebi kaydı yapılamadı:", error.message);
    }
  }

  return request;
}

export function hasValidReportAccess(reportData, accessKey) {
  if (!reportData?.accessKey || !accessKey) return false;

  const expected = Buffer.from(reportData.accessKey);
  const actual = Buffer.from(String(accessKey));

  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function renderAnalysisMarkdown({ result, profile }) {
  const calculationRows = calculationItems(result.calculationRows);
  const risks = listItems(result.risks);
  const nextSteps = listItems(result.nextSteps);
  const sources = listItems(cleanReportSources(result.sources));

  return `# ${profile.serviceType || "Vesta Ön Değerlendirme Raporu"}

## Ön Sonuç
${result.summary || "Model özet üretmedi."}

## Durum
${result.status || "ARAŞTIRILMALI"}

## Kullanılan Bilgiler
- Doğum tarihi: ${profile.birthDate || "Belirtilmedi"}
- Cinsiyet: ${profile.gender || "Belirtilmedi"}
- Sigorta başlangıcı: ${profile.insuranceStartDate || "Belirtilmedi"}
- Sigorta kapsamı: ${profile.insuranceType || "Belirtilmedi"}
- Prim gün sayısı: ${profile.premiumDays || "Belirtilmedi"}
- Rapor oranı / derece: ${profile.disabilityLevel || "Belirtilmedi"}

## Hesaplama Özeti
${calculationRows}

## Riskler
${risks}

## Sonraki Adımlar
${nextSteps}

## Dayanaklar
${sources}

---
Bu rapor bilgi amaçlı ön değerlendirmedir; hukuki danışmanlık değildir.`;
}

function listItems(items) {
  if (!Array.isArray(items) || items.length === 0) return "- Belirtilmedi.";
  return items.map((item) => `- ${item}`).join("\n");
}

function calculationItems(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return "- Hesaplama satırı üretilmedi.";
  return rows
    .map((row) => `- ${row.label}: ${row.value}${row.note ? ` (${row.note})` : ""}`)
    .join("\n");
}

function fromNeonReportRow(row) {
  return toReportRow({
    token: row.token,
    accessKey: row.access_key,
    ownerId: row.owner_id,
    ownerEmail: row.owner_email,
    title: row.title,
    serviceType: row.service_type,
    report: row.report,
    summary: row.summary,
    status: row.status,
    createdAt: row.created_at,
  });
}

function toReportRow(row) {
  return {
    token: row.token,
    accessKey: row.accessKey,
    ownerId: row.ownerId || "",
    ownerEmail: normalizeEmail(row.ownerEmail || row.ownerId),
    title: row.title || row.serviceType || "Vesta Raporu",
    serviceType: row.serviceType || row.title || "Vesta Raporu",
    report: row.report || "",
    summary: row.summary || "",
    status: row.status || "ready",
    createdAt: row.createdAt || new Date().toISOString(),
  };
}

function sortReports(rows) {
  return rows.sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime());
}
