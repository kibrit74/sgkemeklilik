import { normalizeEmail } from "./userSession.js";

export function createNeonDataApiClient({
  dataApiUrl = process.env.NEON_DATA_API_URL,
  jwt = "",
  fetchImpl = fetch,
} = {}) {
  const baseUrl = normalizeDataApiUrl(dataApiUrl);
  const authJwt = normalizeDataApiJwt(jwt);

  return {
    isConfigured: Boolean(baseUrl && authJwt),
    async upsertUser(user) {
      if (!baseUrl || !authJwt) return [];
      return requestJson({
        baseUrl,
        jwt: authJwt,
        fetchImpl,
        path: "app_users?on_conflict=google_sub",
        method: "POST",
        body: {
          google_sub: String(user.id || ""),
          email: normalizeEmail(user.email),
          name: String(user.name || ""),
          avatar_url: String(user.avatarUrl || ""),
          last_login_at: new Date().toISOString(),
        },
        headers: {
          Prefer: "resolution=merge-duplicates,return=representation",
        },
      });
    },
    async createReport(report) {
      if (!baseUrl || !authJwt) return [];
      return requestJson({
        baseUrl,
        jwt: authJwt,
        fetchImpl,
        path: "user_reports",
        method: "POST",
        body: {
          token: report.token,
          access_key: report.accessKey,
          owner_id: String(report.ownerId || ""),
          owner_email: normalizeEmail(report.ownerEmail || report.ownerId),
          title: report.title || report.serviceType || "Vesta Raporu",
          service_type: report.serviceType || report.title || "Vesta Raporu",
          report: report.report || "",
          summary: report.summary || "",
          status: report.status || "ready",
          created_at: report.createdAt || new Date().toISOString(),
        },
        headers: {
          Prefer: "return=representation",
        },
      });
    },
    async listReportsForUser({ ownerEmail }) {
      if (!baseUrl || !authJwt) return [];
      const params = new URLSearchParams({
        select: "id,token,access_key,owner_id,owner_email,title,service_type,report,summary,status,created_at",
        owner_email: `eq.${normalizeEmail(ownerEmail)}`,
        order: "created_at.desc",
      });
      return requestJson({
        baseUrl,
        jwt: authJwt,
        fetchImpl,
        path: `user_reports?${params.toString()}`,
      });
    },
    async getReportByToken({ token: reportToken }) {
      if (!baseUrl || !authJwt) return null;
      const params = new URLSearchParams({
        select: "id,token,access_key,owner_id,owner_email,title,service_type,report,summary,status,created_at",
        token: `eq.${String(reportToken || "")}`,
        limit: "1",
      });
      const rows = await requestJson({
        baseUrl,
        jwt: authJwt,
        fetchImpl,
        path: `user_reports?${params.toString()}`,
      });
      return Array.isArray(rows) ? rows[0] || null : null;
    },
    async createRevisionRequest({ reportToken, ownerEmail, message }) {
      if (!baseUrl || !authJwt) return [];
      return requestJson({
        baseUrl,
        jwt: authJwt,
        fetchImpl,
        path: "revision_requests",
        method: "POST",
        body: {
          report_token: reportToken,
          owner_email: normalizeEmail(ownerEmail),
          message: String(message || "").slice(0, 4000),
          status: "new",
          created_at: new Date().toISOString(),
        },
        headers: {
          Prefer: "return=representation",
        },
      });
    },
    async createApplicationCase(applicationCase) {
      if (!baseUrl || !authJwt) return [];
      return requestJson({
        baseUrl,
        jwt: authJwt,
        fetchImpl,
        path: "application_cases",
        method: "POST",
        body: {
          id: applicationCase.id,
          owner_email: normalizeEmail(applicationCase.ownerEmail || applicationCase.owner_email),
          application_type: applicationCase.applicationType || applicationCase.application_type || "Normal/EYT",
          official_reference: applicationCase.officialReference || applicationCase.official_reference || "",
          barcode: applicationCase.barcode || "",
          submitted_at: applicationCase.submittedAt || applicationCase.submitted_at || null,
          status: applicationCase.status || "prepared",
          note: applicationCase.note || "",
          document_summary: applicationCase.documentSummary || applicationCase.document_summary || "",
          created_at: applicationCase.createdAt || applicationCase.created_at || new Date().toISOString(),
          updated_at: applicationCase.updatedAt || applicationCase.updated_at || new Date().toISOString(),
        },
        headers: {
          Prefer: "return=representation",
        },
      });
    },
    async listApplicationCasesForUser({ ownerEmail }) {
      if (!baseUrl || !authJwt) return [];
      const params = new URLSearchParams({
        select: "id,owner_email,application_type,official_reference,barcode,submitted_at,status,note,document_summary,created_at,updated_at",
        owner_email: `eq.${normalizeEmail(ownerEmail)}`,
        order: "updated_at.desc",
      });
      return requestJson({
        baseUrl,
        jwt: authJwt,
        fetchImpl,
        path: `application_cases?${params.toString()}`,
      });
    },
    async updateApplicationCase(applicationCase) {
      if (!baseUrl || !authJwt) return [];
      const params = new URLSearchParams();
      params.set("id", `eq.${String(applicationCase.id || "")}`);
      params.set("owner_email", `eq.${normalizeEmail(applicationCase.ownerEmail || applicationCase.owner_email)}`);

      return requestJson({
        baseUrl,
        jwt: authJwt,
        fetchImpl,
        path: `application_cases?${params.toString()}`,
        method: "PATCH",
        body: applicationCasePatchBody(applicationCase),
        headers: {
          Prefer: "return=representation",
        },
      });
    },
  };
}

function applicationCasePatchBody(applicationCase) {
  const body = { updated_at: new Date().toISOString() };
  if ("officialReference" in applicationCase) body.official_reference = String(applicationCase.officialReference || "");
  if ("official_reference" in applicationCase) body.official_reference = String(applicationCase.official_reference || "");
  if ("barcode" in applicationCase) body.barcode = String(applicationCase.barcode || "");
  if ("submittedAt" in applicationCase) body.submitted_at = applicationCase.submittedAt || null;
  if ("submitted_at" in applicationCase) body.submitted_at = applicationCase.submitted_at || null;
  if ("status" in applicationCase) body.status = String(applicationCase.status || "prepared");
  if ("note" in applicationCase) body.note = String(applicationCase.note || "");
  if ("documentSummary" in applicationCase) body.document_summary = String(applicationCase.documentSummary || "");
  if ("document_summary" in applicationCase) body.document_summary = String(applicationCase.document_summary || "");
  return body;
}

export function normalizeDataApiUrl(url) {
  const trimmed = String(url || "").trim().replace(/\/+$/, "");
  return trimmed || "";
}

export function normalizeDataApiJwt(jwt) {
  const trimmed = String(jwt || "").trim();
  return trimmed || "";
}

async function requestJson({ baseUrl, jwt, fetchImpl, path, method = "GET", body, headers = {} }) {
  const response = await fetchImpl(`${baseUrl}/${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await readResponseJson(response);

  if (!response.ok) {
    const message = data?.message || data?.error || `Neon Data API hatası (${response.status})`;
    throw new Error(message);
  }

  return data;
}

async function readResponseJson(response) {
  if (typeof response.text === "function") {
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }
  if (typeof response.json === "function") {
    return response.json();
  }
  return null;
}
