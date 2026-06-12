import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const landingSource = readFileSync("src/components/Landing/LandingPage.jsx", "utf8");
const heroReportSource = readFileSync("src/components/Landing/HeroReport.jsx", "utf8");
const trustProofPath = "src/components/Landing/TrustProof.jsx";
const trustProofSource = existsSync(trustProofPath) ? readFileSync(trustProofPath, "utf8") : "";

test("landing hero net ve hukuken temkinli bir vaat kullanir", () => {
  assert.match(landingSource, /SGK emeklilik durumunuzu/);
  assert.match(landingSource, /netleştirin\./);
  assert.match(landingSource, /Rapor, prim ve başvuru bilgilerinizi analiz edin/);
  assert.doesNotMatch(landingSource, /SGK şartlarınızı belge, prim ve mevzuatla/);
  assert.doesNotMatch(landingSource, /erken emekli olur/);
});

test("landing hero tek ana CTA ve ornek rapor ikincil CTA sunar", () => {
  assert.match(landingSource, /Analize Başla/);
  assert.match(landingSource, /href=\{appTarget\}/);
  assert.match(landingSource, /Örnek Raporu Gör/);
  assert.match(landingSource, /href="#ornek-rapor"/);
  assert.doesNotMatch(landingSource, /<a className="secondary-link" href="\/chat"/);
});

test("hero rapor onizlemesi gercekci sonuc sinyalleri ve mikro CTA icerir", () => {
  assert.match(heroReportSource, /aria-label="Vesta analiz raporu önizlemesi"/);
  assert.match(heroReportSource, /Uygunluk/);
  assert.match(heroReportSource, /Eksik prim/);
  assert.match(heroReportSource, /Risk/);
  assert.match(heroReportSource, /Yol haritası/);
  assert.match(heroReportSource, /Örnek raporu görüntüle/);
});

test("landing guven ve urun proof bolumunu hero altinda render eder", () => {
  assert.match(landingSource, /import \{ TrustProof \} from "\.\/TrustProof"/);
  assert.match(landingSource, /<TrustProof \/>/);
  assert.ok(existsSync(trustProofPath), "TrustProof bileşeni oluşturulmalı");
});

test("trust proof sahte logo kullanmadan guven ve veri isleme mesajlarini verir", () => {
  assert.match(trustProofSource, /Google ile giriş/);
  assert.match(trustProofSource, /Rapor arşivi/);
  assert.match(trustProofSource, /Dilekçe indir/);
  assert.match(trustProofSource, /Revizyon iste/);
  assert.match(trustProofSource, /Resmi SGK kararı yerine geçmez/);
  assert.match(trustProofSource, /\/kvkk/);
  assert.doesNotMatch(trustProofSource, /logo|testimonial|müşteri yorumu/i);
});

test("landing hizmet bolumunu uzun aciklamalar yerine kompakt durum kartlariyla sunar", () => {
  assert.match(landingSource, /const useCases = \[/);
  assert.match(landingSource, /className="use-case-grid"/);
  assert.doesNotMatch(landingSource, /className="service-row"/);
  assert.doesNotMatch(landingSource, /Rapor, prim günü ve sigorta başlangıcı aynı analizde değerlendirilir/);
});

test("platform sureci dort kisa adimla anlatilir", () => {
  assert.match(landingSource, /\["Belge gir", UploadCloud\]/);
  assert.match(landingSource, /\["Analiz et", FileTextShim\]/);
  assert.match(landingSource, /\["Riskleri gör", Scale\]/);
  assert.match(landingSource, /\["Çıktı al", CircleCheck\]/);
  assert.doesNotMatch(landingSource, /Landing sayfası tanıtır/);
});

test("FAQ cevaplari varsayilan olarak kapali accordion seklindedir", () => {
  assert.match(landingSource, /useState/);
  assert.match(landingSource, /faq-toggle/);
  assert.match(landingSource, /openFaq === index/);
  assert.doesNotMatch(landingSource, /<article className="faq__item" key=\{question\}>\s*<h3>\{question\}<\/h3>\s*<p>\{answer\}<\/p>/);
});
