import test from "node:test";
import assert from "node:assert/strict";

import { listFixtureCatalog } from "../server/services/fixtureCatalog.js";

test("fixture kataloğu 10 sahte PDF belgesini analiz özetleriyle listeler", () => {
  const catalog = listFixtureCatalog();

  assert.equal(catalog.length, 10);
  assert.ok(catalog.every((item) => item.fileName.endsWith(".pdf")));
  assert.ok(catalog.every((item) => item.documentSummary.includes("Test belgesi")));
  assert.ok(catalog.some((item) => item.id === "test-sgk-red-karari-prim-eksik"));
  assert.ok(catalog.some((item) => item.id === "test-engelli-raporu-sinir-alti-yuzde-38"));
});
