import test from "node:test";
import assert from "node:assert/strict";

import { cleanReportMarkdownSources, cleanReportSources } from "../server/services/reportFormatting.js";

test("server rapor kaynaklarını RAG açıklamalarından temizler", () => {
  assert.deepEqual(cleanReportSources([
    "SGK Genelgesi 2025/4 - 7538 uygulaması ve 6 ay kuralı",
    "Maluliyet ve Çalışma Gücü Yönetmeliği - RAG özeti Yönetmelik açıklaması",
    "SGK Genelgesi 2025/4 - tekrar",
  ]), [
    "SGK Genelgesi 2025/4",
    "Maluliyet ve Çalışma Gücü Yönetmeliği",
  ]);
});

test("server PDF markdown dayanaklarını indirme öncesi temizler", () => {
  const markdown = cleanReportMarkdownSources([
    "# Rapor",
    "",
    "## Dayanaklar",
    "- SGK Genelgesi 2025/4 - 7538 uygulaması ve 6 ay kuralı",
    "- SGK Genelgesi 2025/4 - tekrar",
    "- Maluliyet ve Çalışma Gücü Yönetmeliği - RAG özeti Yönetmelik açıklaması",
  ].join("\n"));

  assert.match(markdown, /- SGK Genelgesi 2025\/4/);
  assert.match(markdown, /- Maluliyet ve Çalışma Gücü Yönetmeliği/);
  assert.doesNotMatch(markdown, /RAG özeti|7538 uygulaması ve 6 ay kuralı|tekrar/);
  assert.equal(markdown.match(/SGK Genelgesi 2025\/4/g).length, 1);
});
