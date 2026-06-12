import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { resolve } from "node:path";

import { summarizeUploadedDocument } from "../server/services/documentTextExtractor.js";

test("kok dizindeki gercek SGK hizmet dokumu PDF'i genel belge onizlemesi olarak tasir", () => {
  const filePath = resolve("sgk_hizmet_dokumu.pdf");
  const stats = statSync(filePath);

  const summary = summarizeUploadedDocument({
    originalName: "sgk_hizmet_dokumu.pdf",
    path: filePath,
    mimetype: "application/pdf",
    size: stats.size,
  });

  assert.match(summary, /sgk_hizmet_dokumu\.pdf/i);
  assert.match(summary, /Çıkarılan metin özeti/i);
  assert.match(summary, /Belge uygunluk notu/i);
  assert.match(summary, /model önce belge alakasını kontrol etmeli/i);
  assert.doesNotMatch(summary, /toplam .* prim g[üu]n[üu]/i);
});

test("uretilen hizmet dokumu fixture'i yuklemede prim ve tescil bilgisini kaybetmez", () => {
  const filePath = resolve("fixtures/test-hizmet-dokumu-yeter-4a.pdf");
  const stats = statSync(filePath);

  const summary = summarizeUploadedDocument({
    originalName: "test-hizmet-dokumu-yeter-4a.pdf",
    path: filePath,
    mimetype: "application/pdf",
    size: stats.size,
  });

  assert.match(summary, /Hizmet Dökümü/i);
  assert.match(summary, /4A/);
  assert.match(summary, /15\.01\.2010/);
  assert.match(summary, /4680/);
  assert.doesNotMatch(summary, /okunamadı|sınırlı/i);
});

test("eski hizmet dokumu alias PDF'i de katalog ozetiyle analiz edilir", () => {
  const filePath = resolve("fixtures/sahte-hizmet-dokumu-uygun.pdf");
  const stats = statSync(filePath);

  const summary = summarizeUploadedDocument({
    originalName: "sahte-hizmet-dokumu-uygun.pdf",
    path: filePath,
    mimetype: "application/pdf",
    size: stats.size,
  });

  assert.match(summary, /Hizmet Dökümü/i);
  assert.match(summary, /4680/);
  assert.doesNotMatch(summary, /okunamadı|sınırlı/i);
});

test("itiraz dilekcesi alias PDF'i rapor orani ve prim bilgisini kaybetmez", () => {
  const filePath = resolve("fixtures/sahte-dilekce-ornegi.pdf");
  const stats = statSync(filePath);

  const summary = summarizeUploadedDocument({
    originalName: "sahte-dilekce-ornegi.pdf",
    path: filePath,
    mimetype: "application/pdf",
    size: stats.size,
  });

  assert.match(summary, /dilekçe/i);
  assert.match(summary, /%52/);
  assert.match(summary, /3900/);
  assert.doesNotMatch(summary, /okunamadı|sınırlı|geçersiz/i);
});

test("alakasiz sigorta policesi SGK hizmet dokumu gibi kazinmaz", () => {
  const summary = summarizeUploadedDocument({
    originalName: "sigorta-policesi.pdf",
    path: "",
    mimetype: "application/pdf",
    size: 320 * 1024,
  });

  assert.match(summary, /sigorta-policesi\.pdf/);
  assert.match(summary, /Belge uygunluk notu/i);
  assert.match(summary, /SGK\/emeklilik verisi olarak doğrulanmadı/i);
  assert.doesNotMatch(summary, /SGK hizmet dökümü/i);
  assert.doesNotMatch(summary, /toplam .* prim günü/i);
});
