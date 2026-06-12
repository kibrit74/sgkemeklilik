import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const packageJson = JSON.parse(readFileSync("package.json", "utf8"));

test("mevzuat ve UTF-8 kontrol scriptleri package komutlarına bağlıdır", () => {
  assert.equal(packageJson.scripts["mevzuat:update"], "node scripts/update-mevzuat.mjs");
  assert.equal(packageJson.scripts["encoding:check"], "node scripts/encoding-check.mjs");
  assert.equal(existsSync("scripts/update-mevzuat.mjs"), true);
  assert.equal(existsSync("scripts/encoding-check.mjs"), true);
});
