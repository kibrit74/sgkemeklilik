import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeAnalysisFormForType,
  shouldShowBorrowingOptions,
  shouldShowDisabilityLevel,
} from "../src/lib/analysisFieldRules.js";

test("normal emeklilikte rapor oranı gizlenir, borçlanma seçenekleri görünür", () => {
  assert.equal(shouldShowDisabilityLevel("Normal emeklilik hesaplama"), false);
  assert.equal(shouldShowBorrowingOptions("Normal emeklilik hesaplama"), true);
});

test("eksik prim analizinde rapor oranı gizlenir, borçlanma seçenekleri görünür", () => {
  assert.equal(shouldShowDisabilityLevel("Eksik prim tamamlama planı"), false);
  assert.equal(shouldShowBorrowingOptions("Eksik prim tamamlama planı"), true);
});

test("rapor odaklı analizlerde rapor oranı alanı görünür", () => {
  assert.equal(shouldShowDisabilityLevel("Engelli emeklilik analizi"), true);
  assert.equal(shouldShowDisabilityLevel("Maluliyet değerlendirmesi"), true);
  assert.equal(shouldShowDisabilityLevel("SGK red itiraz ön analizi"), true);
});

test("analiz türü değişince gizlenen alanların eski değerleri temizlenir", () => {
  const normalized = normalizeAnalysisFormForType({
    serviceType: "Normal emeklilik hesaplama",
    disabilityLevel: "moderate",
    armyDays: 360,
    priorArmy: true,
    birthDays: 720,
  });

  assert.equal(normalized.disabilityLevel, "");
  assert.equal(normalized.armyDays, 360);
  assert.equal(normalized.priorArmy, true);
  assert.equal(normalized.birthDays, 720);

  const reportAnalysis = normalizeAnalysisFormForType({
    serviceType: "Engelli emeklilik analizi",
    disabilityLevel: "moderate",
    armyDays: 360,
    priorArmy: true,
    birthDays: 720,
  });

  assert.equal(reportAnalysis.disabilityLevel, "moderate");
  assert.equal(reportAnalysis.armyDays, "");
  assert.equal(reportAnalysis.priorArmy, false);
  assert.equal(reportAnalysis.birthDays, "");
});
