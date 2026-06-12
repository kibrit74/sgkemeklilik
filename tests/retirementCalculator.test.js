import test from "node:test";
import assert from "node:assert/strict";

import { calculateRetirementReadiness } from "../src/lib/retirementCalculator.js";

test("engelli emeklilik için dereceye göre eksik prim ve süreyi hesaplar", () => {
  const result = calculateRetirementReadiness({
    insuranceStartDate: "2012-05-20",
    premiumDays: 3200,
    disabilityLevel: "mild",
    today: "2026-05-29",
  });

  assert.equal(result.requiredPremiumDays, 4100);
  assert.equal(result.requiredInsuranceYears, 18);
  assert.equal(result.missingPremiumDays, 900);
  assert.equal(result.missingInsuranceYears, 4);
  assert.equal(result.status, "HENÜZ BAŞVURULAMAZ");
});

test("şartları tamamlayan başvuru için başvurulabilir sonucu verir", () => {
  const result = calculateRetirementReadiness({
    insuranceStartDate: "2008-01-10",
    premiumDays: 3900,
    disabilityLevel: "moderate",
    today: "2026-05-29",
  });

  assert.equal(result.requiredPremiumDays, 3700);
  assert.equal(result.requiredInsuranceYears, 16);
  assert.equal(result.missingPremiumDays, 0);
  assert.equal(result.missingInsuranceYears, 0);
  assert.equal(result.status, "BAŞVURULUR");
});

import { calculateNormalRetirement } from "../src/lib/retirementCalculator.js";

test("EYT kapsamındaki normal emeklilik (yaş şartı aranmadan) şartlarını doğru hesaplar", () => {
  const result = calculateNormalRetirement({
    gender: "Erkek",
    birthDate: "1975-04-10",
    insuranceStartDate: "1995-05-20",
    premiumDays: 6000,
    insuranceType: "4A",
    today: "2026-05-29",
  });

  assert.equal(result.eytEligible, true);
  assert.equal(result.requiredAge, 0);
  assert.equal(result.requiredPremium, 5750); // 4A Erkek 1995-05-20 girişi için 5750 gündür
  assert.equal(result.missingPremium, 0);
  assert.equal(result.canApplyNormal, true);
});

test("1999-2008 arası girişli normal emeklilik yaş ve prim şartlarını doğru hesaplar", () => {
  const result = calculateNormalRetirement({
    gender: "Kadin",
    birthDate: "1980-01-01",
    insuranceStartDate: "2002-06-15",
    premiumDays: 7100,
    insuranceType: "4A",
    today: "2026-05-29",
  });

  assert.equal(result.eytEligible, false);
  assert.equal(result.requiredAge, 58);
  assert.equal(result.requiredPremium, 7000);
  assert.equal(result.missingPremium, 0);
  assert.equal(result.currentAge, 46);
  assert.equal(result.missingAge, 12);
  assert.equal(result.canApplyNormal, false);
});

test("2008 sonrası kademeli emeklilik yaş ve prim şartlarını doğru hesaplar", () => {
  const result = calculateNormalRetirement({
    gender: "Erkek",
    birthDate: "1990-01-01",
    insuranceStartDate: "2010-05-10",
    premiumDays: 7200,
    insuranceType: "4A",
    today: "2026-05-29",
  });

  assert.equal(result.eytEligible, false);
  assert.equal(result.requiredPremium, 7200);
  assert.equal(result.missingPremium, 0);
  // Prim tamamlandığı tarihte yıl 2026, yaş sınırı Erkek için 60'tır.
  assert.equal(result.requiredAge, 60);
  assert.equal(result.canApplyNormal, false); // Yaş yetmiyor (36 yaşında)
});

