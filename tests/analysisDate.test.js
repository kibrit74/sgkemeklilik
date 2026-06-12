import test from "node:test";
import assert from "node:assert/strict";

import { getCurrentAnalysisDate, normalizeAnalysisDate } from "../server/services/analysisDate.js";

test("analiz tarihi Istanbul saat dilimine gore uretilir", () => {
  const date = getCurrentAnalysisDate(new Date("2026-05-30T22:30:00.000Z"));

  assert.deepEqual(date, {
    isoDate: "2026-05-31",
    displayDate: "31.05.2026",
    timeZone: "Europe/Istanbul",
  });
});

test("analiz tarihi ISO veya yerel formattan normalize edilir", () => {
  assert.deepEqual(normalizeAnalysisDate("2026-05-31"), {
    isoDate: "2026-05-31",
    displayDate: "31.05.2026",
    timeZone: "Europe/Istanbul",
  });

  assert.deepEqual(normalizeAnalysisDate("31.05.2026"), {
    isoDate: "2026-05-31",
    displayDate: "31.05.2026",
    timeZone: "Europe/Istanbul",
  });
});
