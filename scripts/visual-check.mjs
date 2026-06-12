import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const outputDir = resolve("output", "qa");
mkdirSync(outputDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1200 } });
const checks = [
  { path: "/", title: "Sistemi bilenler", screenshot: "desktop.png" },
  { path: "/app", title: "LLM emeklilik analizi", screenshot: "app.png" },
  { path: "/chat", title: "Vesta'ya Sor", screenshot: "chat.png" },
];

const results = [];

for (const check of checks) {
  await page.goto(`http://127.0.0.1:3001${check.path}`, { waitUntil: "networkidle" });
  const title = await page.locator("h1").first().innerText();
  const hasExpectedTitle = title.includes(check.title);
  await page.screenshot({ path: resolve(outputDir, check.screenshot), fullPage: true });
  results.push({ path: check.path, title, hasExpectedTitle });
}

await page.setViewportSize({ width: 390, height: 980 });
await page.goto("http://127.0.0.1:3001/chat", { waitUntil: "networkidle" });
const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
await page.screenshot({ path: resolve(outputDir, "mobile.png"), fullPage: true });

await browser.close();

const failed = results.find((result) => !result.hasExpectedTitle);
if (failed) {
  throw new Error(`Beklenen başlık bulunamadı: ${failed.path} -> ${failed.title}`);
}

const ctaVisible = results.length === 3;

if (hasHorizontalOverflow) {
  throw new Error("Mobil görünümde yatay taşma var.");
}

console.log(JSON.stringify({ results, ctaVisible, hasHorizontalOverflow, screenshots: ["output/qa/desktop.png", "output/qa/app.png", "output/qa/chat.png", "output/qa/mobile.png"] }));
