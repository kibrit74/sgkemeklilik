import test from "node:test";
import assert from "node:assert/strict";

import { buildMevzuatContext, getMevzuatLibrary } from "../server/services/mevzuatContext.js";

test("mevzuat kütüphanesi tier ve modül tablolarını UTF-8 olarak okur", () => {
  const library = getMevzuatLibrary();

  assert.ok(library.entries.some((entry) => entry.title === "5510"));
  assert.ok(library.entries.some((entry) => entry.title.includes("Maluliyet ve Çalışma Gücü")));
  assert.ok(library.entries.some((entry) => entry.tier === "Tier 1"));
  assert.ok(library.entries.some((entry) => entry.tier === "Tier 2" && entry.module.includes("Eksik prim")));
});

test("mevzuat kütüphanesi resmi kaynaklı md dosyalarını da bağlama alır", () => {
  const library = getMevzuatLibrary();

  assert.ok(library.entries.some((entry) => entry.source?.includes("mevzuat.gov.tr/mevzuat?MevzuatNo=5510")));
  assert.ok(library.entries.some((entry) => entry.source?.includes("MevzuatNo=38968")));
  assert.ok(library.entries.some((entry) => entry.source?.includes("resmigazete.gov.tr/eskiler/2025/01/20250115-1.htm")));
});

test("engelli emeklilik analizinde zorunlu ve modüle uygun kaynaklar seçilir", () => {
  const context = buildMevzuatContext({
    serviceType: "Engelli emeklilik analizi",
    insuranceType: "4A",
    question: "2008 öncesi girişliyim, raporum yeterli mi?",
  });

  assert.match(context.text, /Tier 1/);
  assert.match(context.text, /5510/);
  assert.match(context.text, /7538/);
  assert.match(context.text, /2025\/4/);
  assert.ok(context.sources.some((source) => source.includes("5510") && source.includes("md. 28")));
  assert.ok(context.sources.some((source) => source.includes("Geçici 6") || source.includes("Geçici Madde 6")));
  assert.ok(context.sources.some((source) => source.includes("Maluliyet ve Çalışma Gücü")));
  assert.ok(!context.sources.some((source) => source.includes("Yemek bedeli prim")));
});

test("eksik prim tamamlama analizinde borçlanma kaynakları öne çıkar", () => {
  const context = buildMevzuatContext({
    serviceType: "Eksik prim tamamlama planı",
    question: "Askerlik ve doğum borçlanmasıyla primimi tamamlar mıyım?",
  });

  assert.ok(context.sources.some((source) => source.includes("5510") && source.includes("md. 41")));
  assert.ok(context.sources.some((source) => source.includes("Askerlik Borçlanması")));
  assert.ok(context.sources.some((source) => source.includes("Doğum Borçlanması")));
  assert.ok(context.sources.some((source) => source.includes("İsteğe Bağlı")));
});

test("dilekce ve yazisma isteginde resmi SGK sablon kaynagi baglama girer", () => {
  const context = buildMevzuatContext({
    serviceType: "SGK red itiraz ön analizi",
    question: "Ret kararına göre itiraz dilekçesi ve SGK yazışması hazırla.",
  });

  assert.match(context.text, /SGK dilekce ve yazisma sablonlari/i);
  assert.match(context.text, /Resmi form\/dilekce secimi/i);
  assert.ok(context.sources.some((source) => source.includes("SGK dilekce ve yazisma sablonlari")));
});
