import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const appSource = readFileSync("src/App.jsx", "utf8");
const authModalSource = readFileSync("src/components/AuthModal.jsx", "utf8");
const authUrlSource = readFileSync("src/lib/authUrl.js", "utf8");
const loginPageSource = readFileSync("src/pages/LoginPage.jsx", "utf8");
const dashboardSource = readFileSync("src/components/Dashboard/DashboardPage.jsx", "utf8");
const reportsRoute = readFileSync("server/routes/reports.js", "utf8");
const authRoute = readFileSync("server/routes/auth.js", "utf8");

test("uygulama oturumu backend uzerinden yukler ve dashboard rotasini destekler", () => {
  assert.match(appSource, /fetch\("\/api\/me"/);
  assert.match(appSource, /path\.startsWith\("\/dashboard"\)/);
  assert.match(appSource, /path\.startsWith\("\/login"\)/);
  assert.match(appSource, /DashboardPage/);
  assert.match(appSource, /LoginPage/);
});

test("auth modal yerel sifre saklamak yerine Google girisini baslatir", () => {
  assert.match(authModalSource, /href=\{googleAuthUrl\}/);
  assert.match(authModalSource, /GoogleIcon/);
  assert.match(authUrlSource, /VITE_AUTH_BASE_URL/);
  assert.doesNotMatch(authModalSource, /vesta_users/);
  assert.doesNotMatch(authModalSource, /btoa\(password\)/);
});

test("login sayfasi Google ikonlu premium giris butonu sunar", () => {
  assert.match(loginPageSource, /googleAuthUrl/);
  assert.match(loginPageSource, /GoogleIcon/);
  assert.match(loginPageSource, /google-signin-button/);
});

test("Google girisi backend hostunda baslar ve frontend dashboard'a donebilir", () => {
  assert.match(authUrlSource, /\/auth\/google/);
  assert.match(authRoute, /FRONTEND_URL/);
  assert.match(authRoute, /new URL\("\/dashboard"/);
});

test("rapor dashboard veriyi API'den alir ve revizyon talebi gonderir", () => {
  assert.match(dashboardSource, /fetch\("\/api\/reports"\)/);
  assert.match(dashboardSource, /\/revisions/);
  assert.match(dashboardSource, /Raporu G[öo]r[üu]nt[üu]le/);
});

test("rapor dashboard premium kart onizleme ve otomatik detay secimi kullanir", () => {
  assert.match(dashboardSource, /getReportPreview/);
  assert.match(dashboardSource, /setSelectedReport\(\(current\)/);
  assert.match(dashboardSource, /dashboard-report-row__icon/);
  assert.match(dashboardSource, /report-status-chip/);
  assert.match(dashboardSource, /cleanReportSources/);
  assert.match(dashboardSource, /X-Report-Access-Key/);
});

test("backend Google kullanici oturumu ve rapor revizyon endpointlerini sunar", () => {
  assert.match(authRoute, /openid email profile/);
  assert.match(authRoute, /tokenData\.id_token/);
  assert.match(authRoute, /setSessionCookie\(res,\s*user\)/);
  assert.match(reportsRoute, /router\.get\("\/reports"/);
  assert.match(reportsRoute, /router\.post\("\/reports\/:token\/revisions"/);
  assert.match(reportsRoute, /dataApiJwt/);
});
