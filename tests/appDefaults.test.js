import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const analysisHookSource = readFileSync("src/hooks/useAnalysis.js", "utf8");
const calculatorPageSource = readFileSync("src/components/Calculator/CalculatorPage.jsx", "utf8");
const modelReportSource = readFileSync("src/components/Calculator/ModelReport.jsx", "utf8");

test("analiz formu belge özetini kullanıcıya boş açar", () => {
  assert.match(analysisHookSource, /documentSummary:\s*""/);
  assert.doesNotMatch(analysisHookSource, /documentSummary:\s*"Sağlık kurulu raporumda/);
});

test("fixture ve yükleme akışı belge özet alanını otomatik doldurmaz", () => {
  assert.doesNotMatch(analysisHookSource, /documentSummary:\s*fixture\.documentSummary/);
  assert.doesNotMatch(analysisHookSource, /setForm\(nextForm\)/);
  assert.doesNotMatch(calculatorPageSource, /Sahte test belgesiyle dene|fixture-picker|selectedFixtureId/);
  assert.doesNotMatch(analysisHookSource, /\/api\/fixtures|fixtureDocumentSummary|selectedFixtureId/);
});

test("frontend model hatasında mocap analiz kartı üretmez", () => {
  assert.doesNotMatch(analysisHookSource, /buildLocalFallbackAnalysis/);
  assert.doesNotMatch(analysisHookSource, /setAnalysis\(build/);
  assert.doesNotMatch(analysisHookSource, /yerel-on-kontrol|Yerel ön kontrol|local-fallback/);
});

test("frontend başarılı HTTP içindeki model hatasını analiz sonucu gibi göstermez", () => {
  assert.match(analysisHookSource, /data\.error/);
  assert.match(analysisHookSource, /setAnalysis\(null\)/);
});

test("analiz turleri normal emeklilik ve hesaplama satirlarini destekler", () => {
  assert.match(calculatorPageSource, /Normal emeklilik hesaplama/);
  assert.match(calculatorPageSource, /name="birthDate"/);
  assert.match(calculatorPageSource, /name="gender"/);
  assert.match(modelReportSource, /calculationRows/);
  assert.match(modelReportSource, /Hesaplama özeti/);
});

test("canlı rapor ekranı model adını ve ham RAG açıklamalarını kullanıcıya göstermez", () => {
  assert.doesNotMatch(modelReportSource, /analysis\.model/);
  assert.doesNotMatch(modelReportSource, /<small>/);
  assert.match(modelReportSource, /cleanReportSources/);
  assert.match(modelReportSource, /buildSummarySections/);
});

test("canlı rapor ekranı PDF indirme endpointine erişim anahtarıyla bağlanır", () => {
  assert.match(modelReportSource, /PDF İndir/);
  assert.match(modelReportSource, /\/api\/reports\/\$\{encodeURIComponent\(analysis\.token\)\}\.pdf/);
  assert.match(modelReportSource, /X-Report-Access-Key/);
});
