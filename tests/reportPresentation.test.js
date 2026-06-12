import test from "node:test";
import assert from "node:assert/strict";

import { buildSummarySections, cleanReportSources } from "../src/lib/reportPresentation.js";

test("rapor özeti başlıkları, paragrafları ve maddeleri bölümlere ayırır", () => {
  const sections = buildSummarySections([
    "## Ön değerlendirme",
    "- Başvuru yapılabilir görünüyor.",
    "- Prim günü yeterli.",
    "## Hesaplama",
    "Sigortalılık süresi tamamlanmış.",
  ].join("\n"));

  assert.deepEqual(sections, [
    {
      title: "Ön değerlendirme",
      paragraphs: [],
      items: ["Başvuru yapılabilir görünüyor.", "Prim günü yeterli."],
    },
    {
      title: "Hesaplama",
      paragraphs: ["Sigortalılık süresi tamamlanmış."],
      items: [],
    },
  ]);
});

test("rapor dayanakları RAG açıklamalarından temizlenir ve tekilleştirilir", () => {
  const sources = cleanReportSources([
    "SGK Genelgesi 2025/4 - 7538 Sayılı Kanunla Emeklilik İşlemlerinde Yapılan Değişiklikler - 7538 uygulaması",
    "Maluliyet ve Çalışma Gücü Yönetmeliği - RAG özeti Bu yönetmelik sigortalılar için maluliyet tespiti içerir.",
    "SGK Genelgesi 2025/4 - 7538 uygulaması ve 6 ay kuralı",
    "5510 sayılı Sosyal Sigortalar ve Genel Sağlık Sigortası Kanunu Madde 28",
  ]);

  assert.deepEqual(sources, [
    "SGK Genelgesi 2025/4",
    "Maluliyet ve Çalışma Gücü Yönetmeliği",
    "5510 sayılı Sosyal Sigortalar ve Genel Sağlık Sigortası Kanunu Madde 28",
  ]);
});

test("rapor dayanakları en fazla sekiz temiz kaynak gösterir", () => {
  const sources = cleanReportSources([
    "Kaynak 1 - açıklama",
    "Kaynak 2 - açıklama",
    "Kaynak 3 - açıklama",
    "Kaynak 4 - açıklama",
    "Kaynak 5 - açıklama",
    "Kaynak 6 - açıklama",
    "Kaynak 7 - açıklama",
    "Kaynak 8 - açıklama",
    "Kaynak 9 - açıklama",
  ]);

  assert.equal(sources.length, 8);
  assert.equal(sources.at(-1), "Kaynak 8");
});
