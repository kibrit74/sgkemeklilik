# Vesta Landing Page Roadmap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Vesta landing sayfasını ödüllü ve yüksek dönüşümlü SaaS sayfalarının mantığına yaklaştırmak: ilk ekranda net vaat, ürün kanıtı, güven, sosyal ispat ve tekil karar akışı.

**Architecture:** Mevcut React/Vite yapısı korunur. Landing bileşeni küçük, odaklı alt bileşenlere bölünür; içerik sabit dizilerden yönetilir; ölçüm ve testler davranış odaklı tutulur.

**Tech Stack:** React, Vite, lucide-react, mevcut CSS sistemi, Node test runner, Playwright görsel QA.

---

## Araştırma Kaynakları

- InBuild, "The Complete Guide to SaaS Landing Pages (2026)": SaaS iskeleti hero, social proof, 3-4 feature, testimonial/case study, pricing, FAQ, footer CTA şeklinde akıyor. https://www.inbuild.io/guides/saas-landing-page
- Relaunch, "9 SaaS Landing Page Examples Worth Studying in 2026": Linear, Stripe, Figma örneklerinden alınacak ana ders; sistemi net tanımla, karmaşıklığı modüllere böl, ürünü gerçek yüzeyle kanıtla. https://relaunch.ai/blog/9-saas-landing-page-examples-worth-studying-2026.html
- SaaS Landing Page Examples: canlı örneklerde sık görülen öğeler; sticky CTA, product screenshots, customer logos, testimonials, pricing, comparison table, awards, social proof numbers. https://saaslandingpageexamples.com/
- Spell UI, "25 Best SaaS Landing Pages": Linear için tipografi/odak, Stripe için progressive disclosure ve interaktif detaylar, Figma için gerçek ürün UI'ı ve işbirliği anlatısı öne çıkıyor. https://spell.sh/blog/best-saas-landing-pages
- Web Anatomy, "Best SaaS Websites: 300 Examples": ilk ekranın tek iş yapması, açık vaat + ürün gösterimi + bariz sonraki adım + doğrulanabilir kanıt vurgulanıyor. https://www.webanatomy.ai/best-landing-pages/saas
- Awwwards Landing Page kategorisi: estetik taraf için güçlü animasyon, kompozisyon ve premium etkileşim referansı; fakat conversion stratejisiyle birlikte kullanılmalı. https://www.awwwards.com/websites/landing-page/

## Mevcut Landing Sayfası Özeti

Dosyalar:
- `src/components/Landing/LandingPage.jsx`
- `src/components/Landing/HeroReport.jsx`
- `src/components/SectionTitle.jsx`
- `src/styles.css`

Canlı yapı:
- Hero: "Sistemi bilenler erken emekli olur."
- CTA: "Hesaplama Uygulamasına Git" ve "Vesta'ya Sor"
- Ürün görseli: "Vesta Analiz Raporu" kartı
- Bölümler: hizmet listesi, süreç, SSS, footer
- Eksik ana bölümler: gerçek sosyal ispat, örnek çıktı detayı, fiyat/plan sinyali, case study/testimonial, karşılaştırma, son CTA bandı

## Ana Eksikler ve Riskler

### 1. Hero vaadi güçlü ama hukuki olarak fazla iddialı

"Sistemi bilenler erken emekli olur" akılda kalıyor; fakat SGK/emeklilik gibi hassas bir alanda garanti algısı üretebilir. Daha güvenli ve premium vaat:

> "SGK şartlarınızı belge, prim ve mevzuatla netleştirin."

Alternatif:

> "Emeklilik yol haritanızı rapor ve mevzuatla görün."

### 2. İlk ekran ürünü gösteriyor ama ürünü çalışırken kanıtlamıyor

Rapor kartı iyi bir başlangıç; ancak statik dekor gibi kalıyor. Referans SaaS sayfalarında ürün görseli gerçek veri, örnek çıktı, sekme veya mini demo ile değer kanıtlıyor.

Öneri:
- HeroReport içinde "Uygunluk", "Eksik prim", "Risk", "Yol haritası" gibi gerçekçi örnek sonuçlar gösterilsin.
- "Örnek raporu görüntüle" mikro CTA'sı eklensin.
- Rapor kartı tek yüzey yerine 2 sekmeli mini önizleme olabilir: "Analiz" ve "Dilekçe".

### 3. Sosyal ispat yok

Şu an güven satırı var ama gerçek social proof yok. Bu alanda kullanıcı "bu iş güvenilir mi?" sorusunu çok erken sorar.

Öneri:
- "Kullanıcıların en çok analiz ettiği başlıklar" gibi düşük riskli proof.
- Gerçek müşteri logosu yoksa sahte logo kullanma; bunun yerine ölçülebilir ürün proof'u kullan:
  - "Rapor, prim ve başvuru durumunu aynı akışta toplar"
  - "Çıktı: rapor + dilekçe + revizyon talebi"
  - "KVKK uyumlu geçici belge işleme"

### 4. Conversion akışı ikiye bölünüyor

Hero'da hem hesaplama hem sohbet aynı seviyeye yakın duruyor. SaaS referanslarında ilk aksiyon çoğu zaman tek ve çok nettir.

Öneri:
- Primary CTA: "Analize Başla"
- Secondary CTA: "Örnek Raporu Gör"
- "Vesta'ya Sor" nav içinde kalsın ama hero'da ikinci ana karar olmasın.

### 5. Fiyat/erişim belirsiz

Pricing yok. Ücretli/ücretsiz durum belirsizse kullanıcı karar veremez.

Öneri:
- Tam fiyat yoksa "Başlangıç ücretsiz", "Rapor çıktısı hesap oluşturunca arşivlenir" gibi net erişim sinyali.
- İleride plan varsa kısa pricing bandı:
  - Ön Analiz
  - Rapor + Dilekçe
  - Revizyon Takibi

### 6. Güven ve veri güvenliği ayrı bölüm değil

Belge silme satırı var; fakat SGK/sağlık verisi için yeterince görünür değil.

Öneri:
- "Güvenlik ve veri işleme" bölümü ekle:
  - Google ile güvenli giriş
  - Belgeler geçici işlenir
  - Rapor geçmişi kullanıcı hesabına bağlıdır
  - Resmi karar yerine geçmez uyarısı sade ve görünür verilir

### 7. Sayfa ritmi fazla düz

Hero sonrası hizmet listesi, süreç kartları, FAQ şeklinde doğru ama tahmin edilebilir akıyor. Ödüllü hissi için en az bir "signature" ürün bölümü gerekiyor.

Öneri:
- Hero sonrası "Rapor çıktısında ne görürsünüz?" bölümü.
- 3 kolon yerine rapor ekranı + açıklamalı callout düzeni.
- "Dilekçe üret, indir, revizyon iste" akışını görsel timeline ile göster.

## Öncelikli Yol Haritası

### Faz 1: Hero ve CTA netliği

**Amaç:** İlk 5 saniyede ne yaptığı, kime yaradığı ve ne yapılacağı anlaşılsın.

**Dosyalar:**
- Modify: `src/components/Landing/LandingPage.jsx`
- Modify: `src/components/Landing/HeroReport.jsx`
- Modify: `src/styles.css`
- Test: `tests/landingPage.test.js`

- [ ] Hero başlığını garanti algısı yaratmayan net vaade çevir.
- [ ] Primary CTA'yı "Analize Başla" yap ve oturumsuz kullanıcıyı `/login` rotasına götürmeye devam et.
- [ ] Secondary CTA'yı "Örnek Raporu Gör" yap; sayfa içinde örnek rapor bölümüne anchor ile insin.
- [ ] HeroReport kartını daha gerçekçi rapor özetiyle güncelle.
- [ ] Playwright ile desktop ve mobile ilk ekran taşma/okunabilirlik kontrolü yap.

Kabul kriterleri:
- İlk ekranda tek primary CTA var.
- Hero başlığı SGK kararı garanti etmiyor.
- Rapor önizlemesi ürünü dekor olarak değil çıktı olarak anlatıyor.
- Mobilde yatay taşma yok.

### Faz 2: Sosyal ispat ve güven katmanı

**Amaç:** "Bu platforma sağlık/SGK verimi emanet eder miyim?" sorusuna erken cevap vermek.

**Dosyalar:**
- Create: `src/components/Landing/TrustProof.jsx`
- Modify: `src/components/Landing/LandingPage.jsx`
- Modify: `src/styles.css`
- Test: `tests/landingPage.test.js`

- [ ] Hero altına 3-4 maddelik proof strip ekle: "Google ile güvenli giriş", "Rapor arşivi", "Dilekçe çıktısı", "Revizyon talebi".
- [ ] "Resmi SGK kararı yerine geçmez" uyarısını footer dipnotundan daha görünür fakat korkutmayan bir güven notuna taşı.
- [ ] Sahte müşteri logosu veya sahte testimonial ekleme; gerçek veri yoksa ürün kanıtı kullan.
- [ ] Güven bölümünü "KVKK metni" linkiyle bağla.

Kabul kriterleri:
- Kullanıcı güven mesajını ilk scroll içinde görür.
- Sahte proof yoktur.
- KVKK ve veri işleme yolu erişilebilir durumdadır.

### Faz 3: Ürün çıktı bölümü

**Amaç:** Kullanıcıya "giriş yapınca ne alacağım?" sorusunu göstermeden geçmemek.

**Dosyalar:**
- Create: `src/components/Landing/OutputPreview.jsx`
- Modify: `src/components/Landing/LandingPage.jsx`
- Modify: `src/styles.css`
- Test: `tests/landingPage.test.js`

- [ ] "Rapor ve dilekçe çıktısında ne var?" bölümü ekle.
- [ ] Örnek rapor bölümleri: özet sonuç, dayanak, riskler, eksik belge, yol haritası.
- [ ] Örnek dilekçe bölümleri: kurum, konu, talep, ekler.
- [ ] "Görüntüle / indir / revizyon iste" akışını üçlü kontrol olarak göster.

Kabul kriterleri:
- Kullanıcı rapor ve dilekçe farkını sayfada anlar.
- Dashboard'da vaat edilen görüntüleme, indirme, revizyon isteme akışı landing'de anlatılır.

### Faz 4: Segmentasyon ve kullanım senaryoları

**Amaç:** Her ziyaretçi kendi problemini sayfada hızlı bulsun.

**Dosyalar:**
- Create: `src/components/Landing/UseCases.jsx`
- Modify: `src/components/Landing/LandingPage.jsx`
- Modify: `src/styles.css`

- [ ] Mevcut 6 hizmet satırını koru ama "Benim durumum hangisi?" mantığıyla filtrelenebilir veya daha net gruplu hale getir.
- [ ] Kategoriler: engelli emeklilik, malulen emeklilik, normal/EYT, SGK ret/itiraz, rapor uygunluğu, eksik prim.
- [ ] Her kartta tek sonuç vaadi olsun: "uygunluk gör", "riskleri çıkar", "dilekçe oluştur".

Kabul kriterleri:
- Hizmet listesi bilgi kataloğu gibi değil karar ağacı gibi çalışır.
- Her satır CTA veya anchor davranışıyla bir sonraki aksiyona bağlanır.

### Faz 5: Fiyat/erişim ve son CTA

**Amaç:** Kullanıcıyı sayfa sonunda kararsız bırakmamak.

**Dosyalar:**
- Create: `src/components/Landing/AccessPlans.jsx`
- Modify: `src/components/Landing/LandingPage.jsx`
- Modify: `src/styles.css`

- [ ] Net fiyat yoksa "erişim modeli" bölümü ekle.
- [ ] Minimum plan dili: "Google ile giriş", "rapor arşivi", "dilekçe çıktısı", "revizyon talebi".
- [ ] Sayfa sonuna güçlü CTA bandı ekle: "İlk analizinizi oluşturun".

Kabul kriterleri:
- Sayfa sonunda kullanıcı bir sonraki adımı görür.
- Ücret/fiyat belirsizliği azaltılır veya açıkça "şimdilik ücretsiz/kapalı beta" şeklinde tanımlanır.

### Faz 6: Premium görsel sistem

**Amaç:** Ciddi, güvenilir ve modern SaaS hissini korurken tekdüze broşür görüntüsünü azaltmak.

**Dosyalar:**
- Modify: `src/styles.css`
- Modify: `src/components/Landing/HeroReport.jsx`
- Modify: yeni landing alt bileşenleri

- [ ] Navy/gold ana kimliği koru; güven için sınırlı yeşil/mavi destek rengi ekle.
- [ ] Büyük serif başlık kullanımını sadece hero ve bölüm başlığıyla sınırla; ürün UI metinlerinde daha sıkı sans-serif kullan.
- [ ] Kartları 8-10px radius çizgisinde tut; aşırı dekoratif orb/glow ekleme.
- [ ] Rapor kartlarında gerçek UI yoğunluğu, satır, durum etiketi ve küçük ikonlarla kalite artır.
- [ ] Sticky header CTA davranışını oturum durumuna göre koru.

Kabul kriterleri:
- Sayfa premium ama operatif kalır.
- Ürün ekranları dekoratif değil okunur ve işlev anlatır.
- Desktop ve mobile ilk ekran profesyonel görünür.

## Test ve QA Planı

- `node --test tests/landingPage.test.js tests/headerAuth.test.js`
- `npm.cmd run build`
- `npm.cmd run encoding:check`
- Playwright desktop: `http://localhost:5173/`, 1365x900
- Playwright mobile: `http://localhost:5173/`, 390x844
- Kontrol listesi:
  - İlk ekranda yatay taşma yok
  - Hero CTA oturumsuz kullanıcıyı `/login` rotasına götürür
  - Login olmuş kullanıcı için CTA `/app` rotasına gider
  - Örnek rapor anchor çalışır
  - Konsolda hata yok
  - Türkçe karakterler bozulmamış

## Tavsiye Edilen Uygulama Sırası

1. Faz 1 ve Faz 2 birlikte yapılmalı; en hızlı dönüşüm etkisi burada.
2. Faz 3 ikinci sprintte yapılmalı; ürün değerini gözle görünür hale getirir.
3. Faz 4 ve Faz 5 karar verme akışını tamamlar.
4. Faz 6 her fazın sonunda görsel QA olarak uygulanmalı; ayrı bir "en son makyaj" işi olmamalı.

## Beklenen Etki

- İlk ekranda daha net değer önerisi
- Daha düşük güven bariyeri
- Daha yüksek CTA tıklama ihtimali
- Daha az "bu site ne yapıyor?" belirsizliği
- Rapor, dilekçe, indirme ve revizyon özelliklerinin daha erken anlaşılması

