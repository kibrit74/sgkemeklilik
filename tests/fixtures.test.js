import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const fixtureDir = join(process.cwd(), "fixtures");
const expectedFixtures = [
  "test-hizmet-dokumu-yeter-4a.pdf",
  "test-hizmet-dokumu-eksik-prim-4a.pdf",
  "test-hizmet-dokumu-yeter-4b.pdf",
  "test-hizmet-dokumu-eksik-sure-4a.pdf",
  "test-sgk-red-karari-prim-eksik.pdf",
  "test-sgk-red-karari-rapor-dusuk.pdf",
  "test-engelli-raporu-olumlu-yuzde-52.pdf",
  "test-engelli-raporu-olumlu-yuzde-64.pdf",
  "test-engelli-raporu-sinir-alti-yuzde-38.pdf",
  "test-engelli-raporu-sureli-kontrol.pdf",
];
const legacyFixtures = [
  "sahte-dilekce-ornegi.pdf",
  "sahte-hizmet-dokumu-eksik-prim.pdf",
  "sahte-hizmet-dokumu-uygun.pdf",
  "sahte-saglik-raporu-belirsiz.pdf",
  "sahte-saglik-raporu-yuzde-52.pdf",
  "sahte-sgk-ret-karari.pdf",
];

test("10 adet sahte test belgesi fixture klasöründe PDF olarak bulunur", () => {
  for (const fileName of expectedFixtures) {
    const filePath = join(fixtureDir, fileName);
    assert.equal(existsSync(filePath), true, `${fileName} eksik`);

    const header = readFileSync(filePath).subarray(0, 5).toString("utf8");
    assert.equal(header, "%PDF-");
  }
});

test("eski sahte PDF adları da UTF-8 font gömülü temiz çıktılar olarak yeniden üretilir", () => {
  for (const fileName of legacyFixtures) {
    const filePath = join(fixtureDir, fileName);
    assert.equal(existsSync(filePath), true, `${fileName} eksik`);
    assert.equal(readFileSync(filePath).subarray(0, 5).toString("utf8"), "%PDF-");
    assert.ok(readFileSync(filePath).length > 15000, `${fileName} eski bozuk küçük PDF gibi görünüyor`);
  }
});

test("fixture üretim scripti gerçek TCKN yerine test kimliği kullanır", () => {
  const script = readFileSync(join(process.cwd(), "scripts", "generate-fixtures.mjs"), "utf8");

  assert.match(script, /TEST-0001/);
  assert.doesNotMatch(script, /\b[1-9]\d{10}\b/);
});
