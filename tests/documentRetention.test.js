import test from "node:test";
import assert from "node:assert/strict";

import { getExpiredDocumentIds } from "../server/services/documentRetention.js";

test("bir saatten eski geçici belgeleri silinecek listeye alır", () => {
  const expired = getExpiredDocumentIds(
    [
      { id: "new", uploadedAt: "2026-05-29T09:30:00.000Z" },
      { id: "old", uploadedAt: "2026-05-29T08:10:00.000Z" },
    ],
    "2026-05-29T09:30:01.000Z",
  );

  assert.deepEqual(expired, ["old"]);
});
