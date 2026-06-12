import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { findEncodingIssues } from "../scripts/encoding-check.mjs";

test("encoding kontrolu mojibake bozuk Turkce karakterlerini yakalar", () => {
  const tempDir = mkdtempSync(join(tmpdir(), "encoding-check-"));

  try {
    mkdirSync(join(tempDir, "src"));
    writeFileSync(join(tempDir, "src", "bad.jsx"), `Sayfa y${"\u00c3\u00bc"}kleniyor...`, "utf8");
    writeFileSync(join(tempDir, "src", "good.jsx"), "Sayfa yükleniyor...", "utf8");

    const issues = findEncodingIssues(tempDir);

    assert.equal(issues.length, 1);
    assert.match(issues[0].file, /bad\.jsx$/);
    assert.match(issues[0].reason, /mojibake/i);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
});
