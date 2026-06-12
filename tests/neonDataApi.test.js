import test from "node:test";
import assert from "node:assert/strict";

import { createNeonDataApiClient } from "../server/services/neonDataApi.js";

test("Neon Data API istemcisi raporu kullaniciya bagli olarak kaydeder", async () => {
  const calls = [];
  const client = createNeonDataApiClient({
    dataApiUrl: "https://example.neon.tech/neondb/rest/v1",
    jwt: "jwt-token",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 201,
        async json() {
          return [{ id: "report-db-id", token: "rpt_1" }];
        },
      };
    },
  });

  const rows = await client.createReport({
    token: "rpt_1",
    accessKey: "access",
    ownerId: "google-123",
    ownerEmail: "USER@EXAMPLE.COM",
    serviceType: "Engelli emeklilik analizi",
    report: "Rapor",
    summary: "Ozet",
    createdAt: "2026-05-31T09:00:00.000Z",
  });

  assert.equal(rows[0].id, "report-db-id");
  assert.equal(calls[0].url, "https://example.neon.tech/neondb/rest/v1/user_reports");
  assert.equal(calls[0].options.method, "POST");
  assert.equal(calls[0].options.headers.Authorization, "Bearer jwt-token");
  assert.equal(calls[0].options.headers.Prefer, "return=representation");
  assert.equal(JSON.parse(calls[0].options.body).owner_email, "user@example.com");
});

test("Neon Data API istemcisi kullanici raporlarini filtreli listeler", async () => {
  const calls = [];
  const client = createNeonDataApiClient({
    dataApiUrl: "https://example.neon.tech/neondb/rest/v1/",
    jwt: "jwt-token",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 200,
        async json() {
          return [{ token: "rpt_1", owner_email: "user@example.com" }];
        },
      };
    },
  });

  const rows = await client.listReportsForUser({ ownerEmail: "USER@EXAMPLE.COM" });

  assert.equal(rows.length, 1);
  assert.match(calls[0].url, /user_reports\?select=/);
  assert.match(calls[0].url, /owner_email=eq\.user%40example\.com/);
  assert.match(calls[0].url, /order=created_at\.desc/);
  assert.equal(calls[0].options.headers.Authorization, "Bearer jwt-token");
});

test("Neon Data API JWT yoksa yapilandirilmamis sayilir ve istek atmaz", async () => {
  const calls = [];
  const client = createNeonDataApiClient({
    dataApiUrl: "https://example.neon.tech/neondb/rest/v1/",
    jwt: "",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return { ok: true, status: 200, async json() { return []; } };
    },
  });

  assert.equal(client.isConfigured, false);
  assert.deepEqual(await client.upsertUser({ id: "1", email: "user@example.com" }), []);
  assert.equal(calls.length, 0);
});

test("Neon Data API istemcisi basvuru takip kartlarini yonetir", async () => {
  const calls = [];
  const client = createNeonDataApiClient({
    dataApiUrl: "https://example.neon.tech/neondb/rest/v1",
    jwt: "jwt-token",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: options?.method === "POST" ? 201 : 200,
        async json() {
          return [{ id: "case-1", owner_email: "user@example.com" }];
        },
      };
    },
  });

  await client.createApplicationCase({
    ownerEmail: "USER@EXAMPLE.COM",
    applicationType: "Normal/EYT",
    officialReference: "12345",
    barcode: "ABC",
    submittedAt: "2026-06-02",
    status: "submitted",
    note: "Basvuru yapildi",
    documentSummary: "Basvuru ciktisi gecici analiz edildi.",
  });
  await client.listApplicationCasesForUser({ ownerEmail: "USER@EXAMPLE.COM" });
  await client.updateApplicationCase({
    id: "case-1",
    ownerEmail: "USER@EXAMPLE.COM",
    status: "in_review",
    note: "DYS takipte",
  });

  assert.equal(calls[0].url, "https://example.neon.tech/neondb/rest/v1/application_cases");
  assert.equal(calls[0].options.method, "POST");
  assert.equal(JSON.parse(calls[0].options.body).owner_email, "user@example.com");
  assert.equal(JSON.parse(calls[0].options.body).application_type, "Normal/EYT");
  assert.match(calls[1].url, /application_cases\?select=/);
  assert.match(calls[1].url, /owner_email=eq\.user%40example\.com/);
  assert.match(calls[1].url, /order=updated_at\.desc/);
  assert.match(calls[2].url, /application_cases\?id=eq\.case-1&owner_email=eq\.user%40example\.com/);
  assert.equal(calls[2].options.method, "PATCH");
  assert.equal(JSON.parse(calls[2].options.body).status, "in_review");
});
