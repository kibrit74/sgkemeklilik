import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const headerSource = readFileSync("src/components/Header.jsx", "utf8");

test("giris yapilinca Uygulamaya Git butonu gizlenir", () => {
  assert.match(headerSource, /!\s*user\s*&&\s*currentPage !== "login"\s*&&\s*\(/);
  assert.match(headerSource, /Uygulamaya Git/);
});

test("oturumsuz Uygulamaya Git login sayfasina gider", () => {
  assert.match(headerSource, /href="\/login"/);
  assert.match(headerSource, /handleLinkClick\(event,\s*"\/login"\)/);
  assert.match(headerSource, /currentPage !== "login"/);
});

test("Profil Dashboard ayri nav linki degil kullanici butonu icindedir", () => {
  assert.doesNotMatch(headerSource, /site-navigation[\s\S]*Profil Dashboard[\s\S]*mobile-auth-section/);
  assert.match(headerSource, /className="user-email user-dashboard-link"/);
  assert.doesNotMatch(headerSource, /user-dashboard-label/);
});
