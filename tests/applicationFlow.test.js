import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const appSource = readFileSync("src/App.jsx", "utf8");
const headerSource = readFileSync("src/components/Header.jsx", "utf8");
const footerSource = readFileSync("src/components/Footer.jsx", "utf8");
const dashboardSource = readFileSync("src/components/Dashboard/DashboardPage.jsx", "utf8");
const serverSource = readFileSync("server/index.js", "utf8");
const schemaSource = readFileSync("server/db/neon_schema.sql", "utf8");
const basvuruPath = "src/pages/BasvuruPage.jsx";
const applicationsRoutePath = "server/routes/applications.js";
const applicationStorePath = "server/services/applicationStore.js";
const guideSource = readFileSync("src/lib/applicationGuides.js", "utf8");
const basvuruSource = existsSync(basvuruPath) ? readFileSync(basvuruPath, "utf8") : "";
const basvuruCombinedSource = `${basvuruSource}\n${guideSource}`;
const applicationsRouteSource = existsSync(applicationsRoutePath) ? readFileSync(applicationsRoutePath, "utf8") : "";
const applicationStoreSource = existsSync(applicationStorePath) ? readFileSync(applicationStorePath, "utf8") : "";

test("basvuru sayfasi route ve ana navigasyona eklenir", () => {
  assert.ok(existsSync(basvuruPath), "BasvuruPage olusturulmali");
  assert.match(appSource, /path\.startsWith\("\/basvuru"\)/);
  assert.match(appSource, /BasvuruPage/);
  assert.match(headerSource, /href="\/basvuru"/);
  assert.match(headerSource, /Başvuru\s*</);
  assert.match(footerSource, /href="\/basvuru"/);
  assert.match(footerSource, /Başvuru\s*</);
});

test("basvuru sayfasi resmi e-Devlet akisini guvenli yeni sekmede acar", () => {
  assert.match(basvuruSource, /applicationGuides/);
  assert.match(basvuruCombinedSource, /Normal\/EYT/);
  assert.match(basvuruCombinedSource, /Engelli emeklilik/);
  assert.match(basvuruCombinedSource, /Malulen emeklilik/);
  assert.match(basvuruCombinedSource, /Eksik prim/);
  assert.match(basvuruCombinedSource, /SGK ret\/itiraz/);
  assert.match(basvuruCombinedSource, /https:\/\/www\.turkiye\.gov\.tr\/sgk-tahsis-talep-taahhut-beyan\?yeni=Basvuru/);
  assert.match(basvuruSource, /target="_blank"/);
  assert.match(basvuruSource, /rel="noopener noreferrer"/);
  assert.match(basvuruSource, /turkiye\.gov\.tr/);
  assert.doesNotMatch(basvuruSource, /<iframe/i);
});

test("basvuru rehberi gerekli evraklari ve rapor yetkili kurumlarini listeler", () => {
  assert.match(guideSource, /requiredDocuments/);
  assert.match(guideSource, /reportAuthorities/);
  assert.match(guideSource, /authorityNote/);
  assert.match(guideSource, /Gelir \/ Aylık \/ Ödenek Talep Belgesi/);
  assert.match(guideSource, /SGK Tescil ve Hizmet Dökümü/);
  assert.match(guideSource, /Sağlık Bakanlığı eğitim ve araştırma hastaneleri/);
  assert.match(guideSource, /devlet üniversite hastaneleri/);
  assert.match(guideSource, /SGK sevk yazısı/);
  assert.match(guideSource, /SGK il\/merkez müdürlüğü/);
  assert.match(basvuruSource, /Hazırlanacak belgeler/);
  assert.match(basvuruSource, /Rapor ve yetkili kurum/);
  assert.match(basvuruSource, /selectedGuide\.requiredDocuments/);
  assert.match(basvuruSource, /selectedGuide\.reportAuthorities/);
});

test("basvuru takip API rotasi oturumlu kullanici icin CRUD sozlesmesini sunar", () => {
  assert.ok(existsSync(applicationsRoutePath), "applications route olusturulmali");
  assert.ok(existsSync(applicationStorePath), "application store olusturulmali");
  assert.match(serverSource, /applicationsRouter/);
  assert.match(applicationsRouteSource, /router\.get\("\/applications"/);
  assert.match(applicationsRouteSource, /router\.post\("\/applications"/);
  assert.match(applicationsRouteSource, /router\.patch\("\/applications\/:id"/);
  assert.match(applicationsRouteSource, /readSessionFromRequest/);
  assert.match(applicationStoreSource, /VALID_APPLICATION_STATUSES/);
  assert.match(applicationStoreSource, /prepared/);
  assert.match(applicationStoreSource, /submitted/);
  assert.match(applicationStoreSource, /in_review/);
  assert.match(applicationStoreSource, /needs_action/);
  assert.match(applicationStoreSource, /completed/);
  assert.match(applicationStoreSource, /rejected/);
});

test("basvuru takip kartlari kalici sema ve dashboard alanina baglanir", () => {
  assert.match(schemaSource, /CREATE TABLE IF NOT EXISTS public\.application_cases/);
  assert.match(schemaSource, /owner_email text NOT NULL/);
  assert.match(schemaSource, /application_type text NOT NULL/);
  assert.match(schemaSource, /official_reference text/);
  assert.match(schemaSource, /barcode text/);
  assert.match(schemaSource, /document_summary text/);
  assert.match(dashboardSource, /fetch\("\/api\/applications"\)/);
  assert.match(dashboardSource, /Başvuru Takibi/);
  assert.match(dashboardSource, /application-status-select/);
  assert.match(dashboardSource, /\/api\/applications\/\$\{encodeURIComponent\(application\.id\)\}/);
});
