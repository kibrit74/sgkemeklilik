import test from "node:test";
import assert from "node:assert/strict";

import { buildAnalysisPrompt } from "../server/services/analysisPrompt.js";

test("analiz promptu belge, servis türü ve hukuki uyarıyı içerir", () => {
  const prompt = buildAnalysisPrompt({
    serviceType: "ENGELLİ EMEKLİLİK ANALİZİ",
    documentText: "SGK hizmet dökümü: 3900 gün. Rapor: KOAH.",
    retrievedLawText: "5510 md. 28: engelli emeklilik şartları.",
  });

  assert.match(prompt, /ENGELLİ EMEKLİLİK ANALİZİ/);
  assert.match(prompt, /SGK hizmet dökümü: 3900 gün/);
  assert.match(prompt, /5510 md\. 28/);
  assert.match(prompt, /hukuki danışmanlık değildir/);
});
