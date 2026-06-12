import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const documentsRoute = readFileSync("server/routes/documents.js", "utf8");
const reportsRoute = readFileSync("server/routes/reports.js", "utf8");
const retirementRoute = readFileSync("server/routes/retirement.js", "utf8");
const uploadHook = readFileSync("src/hooks/useDocumentUpload.js", "utf8");
const historyPage = readFileSync("src/components/Calculator/HistoryPage.jsx", "utf8");

test("belge yukleme tokenlari istemciden gelen demo degerlere dusmez", () => {
  assert.doesNotMatch(documentsRoute, /req\.body\.token\s*\|\|/);
  assert.doesNotMatch(uploadHook, /demo_\$\{Date\.now\(\)\}/);
  assert.doesNotMatch(retirementRoute, /req\.body\.token\s*\|\|\s*"demo"/);
  assert.doesNotMatch(retirementRoute, /req\.body\.uploadToken\s*\|\|\s*req\.body\.token\s*\|\|\s*"demo"/);
});

test("cleanup endpointi sabit varsayilan token kabul etmez", () => {
  assert.doesNotMatch(documentsRoute, /vesta-secure-cleanup-key-2026/);
  assert.match(documentsRoute, /process\.env\.CLEANUP_TOKEN/);
});

test("rapor PDF erisimi token yaninda erisim anahtari ister ve anlik PDF endpointi kullanilmaz", () => {
  assert.match(reportsRoute, /X-Report-Access-Key/i);
  assert.doesNotMatch(reportsRoute, /pdf-on-the-fly/);
  assert.doesNotMatch(historyPage, /pdf-on-the-fly/);
});

test("rapor PDF route'u genel rapor detay route'undan once tanimlanir", () => {
  assert.ok(
    reportsRoute.indexOf('router.get("/reports/:token.pdf"') < reportsRoute.indexOf('router.get("/reports/:token"'),
    "PDF route'u genel :token route'undan once gelmeli; aksi halde .pdf istekleri 404'a dusebilir.",
  );
});
