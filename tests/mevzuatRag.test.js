import test from "node:test";
import assert from "node:assert/strict";

import {
  getMevzuatFilesForCategory,
  loadMevzuatContextForCategory,
  validateMevzuatFiles,
} from "../server/services/mevzuatRag.js";

test("kategori mevzuat dosya eşleşmesi engelli emeklilik kaynaklarını seçer", () => {
  assert.deepEqual(getMevzuatFilesForCategory("engelli_emeklilik"), [
    "kanunlar/5510_md28_emeklilik.md",
    "kanunlar/7538_engelli_reform.md",
    "kanunlar/eski_kanunlar_gecis.md",
    "yonetmelikler/maluliyet_yonetmelik_ek1.md",
    "yonetmelikler/sosyal_sigorta_islemleri_yonetmeligi.md",
    "genelgeler/sgk_2025_4.md",
    "kararlar/yargitay_10hd_engelli_emeklilik.md",
  ]);
});

test("mapping içindeki tüm mevzuat dosyaları UTF-8 markdown olarak bulunur", () => {
  assert.deepEqual(validateMevzuatFiles(), []);
});

test("olmayan veya boş kaynakla cevap üretmeye zorlanmaz", () => {
  const context = loadMevzuatContextForCategory("bilinmeyen_kategori");

  assert.equal(context.isSufficient, false);
  assert.equal(context.text, "");
  assert.deepEqual(context.sources, []);
});

test("itiraz dilekcesi kategorisi resmi dilekce ve yazisma sablonlarini yukler", () => {
  const files = getMevzuatFilesForCategory("itiraz_dilekcesi");
  const context = loadMevzuatContextForCategory("itiraz_dilekcesi");

  assert.ok(files.includes("usuller/sgk_dilekce_yazisma_sablonlari.md"));
  assert.match(context.text, /Kurum Saglik Kurulu kararina itiraz dilekcesi/i);
  assert.match(context.text, /Gelir\/Aylik\/Odenek Talep Belgesi/i);
  assert.ok(context.sources.some((source) => source.includes("SGK dilekce ve yazisma sablonlari")));
});
