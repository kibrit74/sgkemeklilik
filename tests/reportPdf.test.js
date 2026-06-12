import test from "node:test";
import assert from "node:assert/strict";
import { PassThrough } from "node:stream";

import { writeReportPdf } from "../server/routes/reports.js";

test("rapor PDF çıktısı Türkçe karakterli içerikle üretilebilir", async () => {
  const response = new PassThrough();
  const headers = {};
  const chunks = [];
  response.setHeader = (key, value) => {
    headers[key] = value;
  };
  response.on("data", (chunk) => chunks.push(chunk));

  const finished = new Promise((resolve, reject) => {
    response.on("finish", resolve);
    response.on("error", reject);
  });

  writeReportPdf(response, "Vesta Ön Değerlendirme Raporu", [
    "# Engelli Emeklilik Analizi",
    "## Ön Sonuç",
    "- Türkçe karakter testi: ç, ğ, ı, İ, ö, ş, ü.",
    "## Dayanaklar",
    "- Maluliyet ve Çalışma Gücü Yönetmeliği - RAG özeti Kullanıcıya görünmemeli",
  ].join("\n"));

  await finished;

  const buffer = Buffer.concat(chunks);
  assert.equal(headers["Content-Type"], "application/pdf");
  assert.match(headers["Content-Disposition"], /vesta-sgk-raporu\.pdf/);
  assert.equal(buffer.subarray(0, 5).toString("utf8"), "%PDF-");
  assert.ok(buffer.length > 5000);
});
