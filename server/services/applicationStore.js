import { randomUUID } from "node:crypto";
import { applicationCases } from "../lib/state.js";
import { createNeonDataApiClient } from "./neonDataApi.js";
import { normalizeEmail } from "./userSession.js";

export const VALID_APPLICATION_STATUSES = new Set([
  "prepared",
  "submitted",
  "in_review",
  "needs_action",
  "completed",
  "rejected",
]);

export function normalizeApplicationStatus(status) {
  const normalized = String(status || "prepared").trim();
  return VALID_APPLICATION_STATUSES.has(normalized) ? normalized : "prepared";
}

export function createApplicationCaseRecord({
  ownerEmail = "",
  applicationType = "",
  officialReference = "",
  barcode = "",
  submittedAt = "",
  status = "prepared",
  note = "",
  documentSummary = "",
} = {}) {
  const id = `app_${randomUUID()}`;
  const now = new Date().toISOString();
  const record = {
    id,
    ownerEmail: normalizeEmail(ownerEmail),
    applicationType: String(applicationType || "Normal/EYT").slice(0, 120),
    officialReference: String(officialReference || "").slice(0, 120),
    barcode: String(barcode || "").slice(0, 160),
    submittedAt: normalizeSubmittedAt(submittedAt),
    status: normalizeApplicationStatus(status),
    note: String(note || "").slice(0, 4000),
    documentSummary: String(documentSummary || "").slice(0, 4000),
    createdAt: now,
    updatedAt: now,
  };

  applicationCases.set(id, record);
  return record;
}

export async function persistApplicationCase(record, options = {}) {
  const client = createNeonDataApiClient({ jwt: options.dataApiJwt });
  if (!client.isConfigured) return { persisted: false, reason: "not_configured" };

  try {
    await client.createApplicationCase(record);
    return { persisted: true };
  } catch (error) {
    console.warn("Neon başvuru takip kaydı yapılamadı:", error.message);
    return { persisted: false, reason: error.message };
  }
}

export async function listApplicationCasesForOwner(ownerEmail, options = {}) {
  const normalizedOwnerEmail = normalizeEmail(ownerEmail);
  const memoryRows = Array.from(applicationCases.values())
    .filter((application) => normalizeEmail(application.ownerEmail) === normalizedOwnerEmail)
    .map(toApplicationCaseRow);

  const client = createNeonDataApiClient({ jwt: options.dataApiJwt });
  if (!client.isConfigured) return sortApplicationCases(memoryRows);

  try {
    const rows = await client.listApplicationCasesForUser({ ownerEmail: normalizedOwnerEmail });
    const mappedRows = rows.map(fromNeonApplicationCaseRow);
    const merged = new Map();
    [...memoryRows, ...mappedRows].forEach((row) => merged.set(row.id, row));
    return sortApplicationCases(Array.from(merged.values()));
  } catch (error) {
    console.warn("Neon başvuru takip listesi alınamadı:", error.message);
    return sortApplicationCases(memoryRows);
  }
}

export async function updateApplicationCaseRecord({ id, ownerEmail, updates = {}, dataApiJwt = "" }) {
  const normalizedOwnerEmail = normalizeEmail(ownerEmail);
  const current = applicationCases.get(id);
  const patch = sanitizeApplicationUpdates(updates);

  if (current && normalizeEmail(current.ownerEmail) === normalizedOwnerEmail) {
    const updated = { ...current, ...patch, updatedAt: new Date().toISOString() };
    applicationCases.set(id, updated);
    await persistApplicationCaseUpdate({ id, ownerEmail: normalizedOwnerEmail, updates: updated, dataApiJwt });
    return toApplicationCaseRow(updated);
  }

  const client = createNeonDataApiClient({ jwt: dataApiJwt });
  if (!client.isConfigured) return null;

  try {
    const rows = await client.updateApplicationCase({ id, ownerEmail: normalizedOwnerEmail, ...patch });
    return rows?.[0] ? fromNeonApplicationCaseRow(rows[0]) : null;
  } catch (error) {
    console.warn("Neon başvuru takip güncellemesi yapılamadı:", error.message);
    return null;
  }
}

async function persistApplicationCaseUpdate({ id, ownerEmail, updates, dataApiJwt }) {
  const client = createNeonDataApiClient({ jwt: dataApiJwt });
  if (!client.isConfigured) return;

  try {
    await client.updateApplicationCase({ id, ownerEmail, ...updates });
  } catch (error) {
    console.warn("Neon başvuru takip güncellemesi yapılamadı:", error.message);
  }
}

function sanitizeApplicationUpdates(updates) {
  const patch = {};
  if ("officialReference" in updates) patch.officialReference = String(updates.officialReference || "").slice(0, 120);
  if ("barcode" in updates) patch.barcode = String(updates.barcode || "").slice(0, 160);
  if ("submittedAt" in updates) patch.submittedAt = normalizeSubmittedAt(updates.submittedAt);
  if ("status" in updates) patch.status = normalizeApplicationStatus(updates.status);
  if ("note" in updates) patch.note = String(updates.note || "").slice(0, 4000);
  if ("documentSummary" in updates) patch.documentSummary = String(updates.documentSummary || "").slice(0, 4000);
  return patch;
}

function normalizeSubmittedAt(value) {
  const text = String(value || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
}

function fromNeonApplicationCaseRow(row) {
  return toApplicationCaseRow({
    id: row.id,
    ownerEmail: row.owner_email,
    applicationType: row.application_type,
    officialReference: row.official_reference,
    barcode: row.barcode,
    submittedAt: row.submitted_at,
    status: row.status,
    note: row.note,
    documentSummary: row.document_summary,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

function toApplicationCaseRow(row) {
  return {
    id: row.id,
    ownerEmail: normalizeEmail(row.ownerEmail),
    applicationType: row.applicationType || "Normal/EYT",
    officialReference: row.officialReference || "",
    barcode: row.barcode || "",
    submittedAt: row.submittedAt || "",
    status: normalizeApplicationStatus(row.status),
    note: row.note || "",
    documentSummary: row.documentSummary || "",
    createdAt: row.createdAt || new Date().toISOString(),
    updatedAt: row.updatedAt || row.createdAt || new Date().toISOString(),
  };
}

function sortApplicationCases(rows) {
  return rows.sort((left, right) => new Date(right.updatedAt || right.createdAt).getTime() - new Date(left.updatedAt || left.createdAt).getTime());
}
