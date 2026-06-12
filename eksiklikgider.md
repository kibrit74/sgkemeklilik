# Vesta — Kapsamlı İyileştirme Planı

Projenin tüm kaynak dosyaları tarandı. **Backend 12 dosya** ve **frontend 6 dosya** iki ayrı uzman alt agent tarafından paralel analiz edildi. Toplam **57 bulgu** tespit edildi.

> [!IMPORTANT]
> Veritabanı entegrasyonu (Supabase) henüz yapılmamıştır — bu kısım kapsam dışıdır. Plan, mevcut kodun kalitesini yükseltmeye odaklanır.

---

## Tespit Edilen Sorunlar Özeti

| Kategori | Kritik 🔴 | Önemli 🟡 | İyileştirme 🔵 | Toplam |
|---|---|---|---|---|
| **Backend** | 7 | 10 | 14 | 31 |
| **Frontend** | 4 | 7 | 9 | 20 |
| **Ortak** | 2 | 2 | 2 | 6 |
| **Toplam** | **13** | **19** | **25** | **57** |

---

## 🔴 Kritik Sorunlar — Backend

| # | Sorun | Dosya | Detay |
|---|---|---|---|
| B1 | **Rate limiting yok** | [index.js](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js) | Tüm API endpoint'leri sınırsız istek kabul ediyor. `/api/chat` ve `/api/llm/analyze` pahalı LLM API'lere istek yapıyor — kötüye kullanımda kota tüketimi ve maliyet riski yüksek |
| B2 | **CORS yapılandırması yok** | [index.js](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js) | Herhangi bir origin'den API'ye istek atılabilir. Özellikle `/api/payment/webhook`, `/api/chat`, `/api/llm/analyze` korumasız |
| B3 | **Authentication / Authorization yok** | [index.js](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js) | `/api/analysis/start`, `/api/llm/analyze`, `/api/documents`, `/api/chat`, `/api/reports/:token.pdf` dahil tüm endpoint'ler anonim erişime açık |
| B4 | **Ödeme webhook'u bypass edilebilir** | [payment.js:3-6](file:///c:/Users/yavuz/Desktop/sgkemekli/server/services/payment.js#L3-L6) | `SHOPIER_SECRET` tanımlı değilse `verifyWebhookSignature` her zaman `true` döner — herkes sahte ödeme webhook'u gönderebilir |
| B5 | **PDF token IDOR açığı** | [index.js:247-258](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js#L247-L258) | `/api/reports/:token.pdf` endpoint'inde token doğrulaması yok. Token tahmin edilebilir (`demo_timestamp`). Başkasının raporuna erişim riski |
| B6 | **OAuth state parametresi sabit** | [index.js:76](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js#L76) | `state` = `SESSION_SECRET || "local"` — CSRF koruması sağlamaz. Callback'te state doğrulaması da yapılmıyor |
| B7 | **Refresh token .env'ye yazılıyor** | [index.js:109](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js#L109) | Production'da dosya sistemi güvenli olmayabilir, çoklu instance'larda senkronizasyon sorunu |

## 🔴 Kritik Sorunlar — Frontend

| # | Sorun | Dosya | Detay |
|---|---|---|---|
| F1 | **Monolitik App.jsx (802 satır, 28KB)** | [App.jsx](file:///c:/Users/yavuz/Desktop/sgkemekli/src/App.jsx) | 15 bileşen, 3 sayfa, iş mantığı hepsi tek dosyada. Bakım, test ve code splitting imkansız |
| F2 | **Error Boundary yok** | [App.jsx](file:///c:/Users/yavuz/Desktop/sgkemekli/src/App.jsx) | Herhangi bir runtime hatası tüm uygulamayı beyaz ekranla çökertir. Özellikle LLM yanıtlarındaki `null` erişimlerde risk yüksek |
| F3 | **Form validasyonu yok** | [App.jsx:429-542](file:///c:/Users/yavuz/Desktop/sgkemekli/src/App.jsx#L429-L542) | Hiçbir alan `required` değil, tarih gelecek olabilir, prim gün negatif olabilir, boş formla analiz tetiklenebilir |
| F4 | **popstate dinlenmiyor — geri butonu bozuk** | [App.jsx:68-77](file:///c:/Users/yavuz/Desktop/sgkemekli/src/App.jsx#L68-L77) | `pushState` kullanılıyor ama `popstate` olayı dinlenmiyor. Tarayıcı geri/ileri butonları çalışmaz |

---

## 🟡 Önemli Eksiklikler — Backend

| # | Sorun | Dosya | Detay |
|---|---|---|---|
| B8 | **Global error handler yok** | [index.js](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js) | Async endpoint'lerdeki yakalanmayan hatalar 500 stack trace döndürür veya sunucuyu çökertir |
| B9 | **Async endpoint'lerde try-catch eksik** | [index.js:175,194](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js#L175) | `/api/analysis/start` ve `/api/chat` endpoint'lerinde try-catch yok. `UnhandledPromiseRejection` riski |
| B10 | **Input validation yok** | [index.js](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js) | Hiçbir POST endpoint'inde body schema doğrulaması yapılmıyor |
| B11 | **Monolitik server dosyası (390 satır)** | [index.js](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js) | Route tanımları, middleware, env yönetimi, yardımcı fonksiyonlar tek dosyada |
| B12 | **In-memory veri depolama** | [index.js:44-46](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js#L44-L46) | `sessions`, `uploadedDocuments`, `reports` Map'leri sınırsız büyür, restart'ta veri kaybı |
| B13 | **LLM JSON parse güvenliği** | [llmAnalysis.js:345-353](file:///c:/Users/yavuz/Desktop/sgkemekli/server/services/llmAnalysis.js#L345-L353) | `parseJsonFromModel` hata fırlatırsa crash. Fallback mekanizması yok |
| B14 | **Prompt injection riski** | [chatAssistant.js:245-281](file:///c:/Users/yavuz/Desktop/sgkemekli/server/services/chatAssistant.js#L245-L281) | Kullanıcı mesajı sanitize edilmeden prompt'a enjekte ediliyor |
| B15 | **`execSync` kullanımı** | [llmAnalysis.js:313-314](file:///c:/Users/yavuz/Desktop/sgkemekli/server/services/llmAnalysis.js#L313-L314) | `gcloud auth print-access-token` ana thread'i bloklar |
| B16 | **Cleanup endpoint korumasız** | [index.js:296-298](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js#L296-L298) | `/api/documents/cleanup` kimlik doğrulaması olmadan dosya silebilir |
| B17 | **Dosya içerik doğrulama eksik** | [index.js:37-40](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js#L37-L40) | Multer sadece MIME type kontrol ediyor, magic bytes doğrulanmıyor |

## 🟡 Önemli Eksiklikler — Frontend

| # | Sorun | Dosya | Detay |
|---|---|---|---|
| F5 | **CSS monoliti (24KB, 1485 satır)** | [styles.css](file:///c:/Users/yavuz/Desktop/sgkemekli/src/styles.css) | Global namespace, element selector'lar, scoped styling yok |
| F6 | **Code splitting / lazy loading yok** | [App.jsx:82-84](file:///c:/Users/yavuz/Desktop/sgkemekli/src/App.jsx#L82-L84) | Tüm sayfalar tek bundle'da |
| F7 | **Chat auto-scroll yok** | [App.jsx:621-635](file:///c:/Users/yavuz/Desktop/sgkemekli/src/App.jsx#L621-L635) | Yeni mesajda otomatik scroll yok |
| F8 | **Mobil hamburger menü yok** | [App.jsx:90-112](file:///c:/Users/yavuz/Desktop/sgkemekli/src/App.jsx#L90-L112) | 820px altında yatay scroll — kötü mobil UX |
| F9 | **Erişilebilirlik (a11y) eksiklikleri** | [App.jsx](file:///c:/Users/yavuz/Desktop/sgkemekli/src/App.jsx) | Skip-to-content yok, focus management eksik, `fieldset/legend` yerine `div`, gizli input'ta `aria-label` yok |
| F10 | **KVKK/Aydınlatma sayfaları eksik** | [App.jsx:781-782](file:///c:/Users/yavuz/Desktop/sgkemekli/src/App.jsx#L781-L782) | `#kvkk` ve `#aydinlatma` linkleri placeholder |
| F11 | **API hata yönetimi zayıf** | [App.jsx:328-394](file:///c:/Users/yavuz/Desktop/sgkemekli/src/App.jsx#L328-L394) | JSON olmayan yanıtlarda crash, timeout yönetimi yok, AbortController kullanılmıyor |

---

## 🔵 İyileştirme Önerileri (Seçme)

| # | Öneri | Alan | Detay |
|---|---|---|---|
| I1 | Helmet middleware | Backend | HTTP güvenlik header'ları eksik |
| I2 | Yapılandırılmış loglama (pino/winston) | Backend | `console.log` yerine request ID + timestamp + level |
| I3 | Graceful shutdown | Backend | SIGTERM/SIGINT handler yok |
| I4 | Deep health check | Backend | Mevzuat dosyaları + LLM bağlantısı durumu |
| I5 | `normalizeText` DRY ihlali | Backend | İki dosyada aynı fonksiyon, `chatProfile.js`'de duplicate satırlar |
| I6 | Windows path separator fix | Backend | [mevzuatContext.js:166](file:///c:/Users/yavuz/Desktop/sgkemekli/server/services/mevzuatContext.js#L166) `\\` → `join()` |
| I7 | SEO meta tag'leri | Frontend | Open Graph, Twitter Card, canonical URL, sayfa bazlı title |
| I8 | Scroll reveal animasyonları | Frontend | Premium UX hissi |
| I9 | Skeleton loading states | Frontend | LLM bekleme sırasında UX |
| I10 | CalculatorApp state → `useReducer` | Frontend | 13 useState hook'u → gruplandırma |
| I11 | Font self-hosting | Frontend | KVKK uyumluluğu + performans |
| I12 | Vite build optimizasyonu | Frontend | manualChunks, sourcemap |

---

## Proposed Changes

### Backend — Güvenlik ve Altyapı

#### [NEW] server/middleware/rateLimiter.js
Express rate limiting. LLM endpoint'leri: dakikada 5, genel API: dakikada 30, belge yükleme: dakikada 10.

#### [NEW] server/middleware/errorHandler.js
Global error handling middleware. Production'da stack trace gizleme, yapılandırılmış hata response formatı.

#### [NEW] server/middleware/inputValidator.js
Body/query validation middleware. `zod` veya `express-validator` ile schema tanımı.

#### [NEW] server/middleware/securityHeaders.js
Helmet benzeri güvenlik header'ları: CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy.

#### [NEW] server/middleware/cors.js
CORS yapılandırması: izin verilen origin'ler whitelist ile kontrol.

#### [NEW] server/lib/logger.js
Yapılandırılmış logger (pino). Request ID, timestamp, level ile JSON log.

#### [NEW] server/routes/ (9 dosya)
Route dosyalarının ayrıştırılması: health, auth, retirement, payment, documents, analysis, chat, reports, fixtures.

#### [MODIFY] [index.js](file:///c:/Users/yavuz/Desktop/sgkemekli/server/index.js)
- Middleware zinciri: CORS → security headers → rate limiter → body parser → routes → error handler
- Route'ları ayrı dosyalardan import
- Graceful shutdown (SIGTERM/SIGINT)
- ~390 satır → ~80 satır

#### [MODIFY] [payment.js](file:///c:/Users/yavuz/Desktop/sgkemekli/server/services/payment.js)
- Secret yoksa `false` dönmeli, log uyarısı

#### [MODIFY] [llmAnalysis.js](file:///c:/Users/yavuz/Desktop/sgkemekli/server/services/llmAnalysis.js)
- `parseJsonFromModel` try-catch + fallback
- `execSync` → `execFile` (async) veya dev-only
- Request timeout ekleme

#### [MODIFY] [chatAssistant.js](file:///c:/Users/yavuz/Desktop/sgkemekli/server/services/chatAssistant.js)
- Kullanıcı girdilerini `<user_input>` delimiterleri ile sarma
- Prompt'ta injection koruması kuralı

#### [MODIFY] [chatProfile.js](file:///c:/Users/yavuz/Desktop/sgkemekli/server/services/chatProfile.js)
- Duplicate `normalizeText` replaceAll çağrılarını kaldırma (satır 185-190 silinecek)

#### [MODIFY] [mevzuatContext.js](file:///c:/Users/yavuz/Desktop/sgkemekli/server/services/mevzuatContext.js)
- `${directory}\\${item}` → `join(directory, item)`

---

### Frontend — Mimari Yeniden Yapılandırma

#### [NEW] src/components/
Bileşen dosyaları:
```
components/
├── Header.jsx
├── Footer.jsx
├── VestaLogo.jsx
├── SectionTitle.jsx
├── ErrorBoundary.jsx
├── Landing/
│   ├── LandingPage.jsx
│   ├── HeroReport.jsx
│   └── ServiceList.jsx
├── Calculator/
│   ├── CalculatorPage.jsx
│   ├── DocumentUpload.jsx
│   ├── ModelReport.jsx
│   └── ModelError.jsx
└── Chat/
    ├── ChatPage.jsx
    └── ChatComposer.jsx
```

#### [NEW] src/hooks/
Custom hook'lar:
- `useRouter.js` — pushState + popstate SPA routing
- `useChat.js` — Chat state + auto-scroll
- `useAnalysis.js` — useReducer ile analiz form state
- `useDocumentUpload.js` — Dosya yükleme mantığı

#### [NEW] src/styles/
CSS modülerleştirme:
- `variables.css` — CSS custom properties
- `base.css` — Reset, tipografi
- `layout.css` — Grid, flex
- `landing.css` — Landing page
- `calculator.css` — Hesaplama ekranı
- `chat.css` — Sohbet ekranı
- `components.css` — Ortak bileşen stilleri

#### [NEW] src/pages/KvkkPage.jsx
KVKK Aydınlatma Metni sayfası.

#### [MODIFY] [App.jsx](file:///c:/Users/yavuz/Desktop/sgkemekli/src/App.jsx)
- 802 satır → ~60 satır (sadece routing + lazy imports)
- `React.lazy` + `Suspense` ile code splitting
- `popstate` event listener
- `useCallback` ile navigate memoization

#### [MODIFY] [main.jsx](file:///c:/Users/yavuz/Desktop/sgkemekli/src/main.jsx)
- ErrorBoundary wrapper ekleme

#### [MODIFY] [index.html](file:///c:/Users/yavuz/Desktop/sgkemekli/index.html)
- Open Graph + Twitter Card meta tag'leri
- Canonical URL
- Font preload

---

## Uygulama Sırası (4 Faz)

### Faz 1 — Kritik Güvenlik Düzeltmeleri (Backend)
1. ✅ `payment.js` secret kontrolü → `false` varsayılan
2. CORS middleware
3. Rate limiting middleware
4. Global error handler
5. Security headers (Helmet)
6. Input validation (kritik endpoint'ler)
7. Async endpoint try-catch sarmalama

### Faz 2 — Backend Mimari İyileştirme
8. Route dosyalarına ayrıştırma (`routes/`)
9. Yapılandırılmış loglama (pino)
10. LLM JSON parse güvenliği + fallback
11. Cross-platform path fix
12. Duplicate normalizeText fix
13. Graceful shutdown
14. Prompt injection koruması

### Faz 3 — Frontend Mimari Yeniden Yapılandırma
15. ErrorBoundary ekleme
16. `popstate` routing fix
17. Component dosyalarına ayrıştırma
18. Custom hook'lar (useRouter, useChat, useAnalysis, useDocumentUpload)
19. CSS modülerleştirme
20. Code splitting (React.lazy)

### Faz 4 — Frontend UX ve Kalite
21. Form validasyonları (client-side)
22. Chat auto-scroll
23. Mobil hamburger menü
24. SEO meta tag'leri
25. KVKK/Aydınlatma sayfası
26. Skeleton loading states
27. Erişilebilirlik iyileştirmeleri
28. Vite build optimizasyonu

---

## Verification Plan

### Automated Tests
```bash
npm test          # 14 mevcut test dosyasının geçtiğini doğrula
npm run build     # Build hatası olmadığını doğrula
npm run typecheck # TypeScript tip kontrolü
```

### Manuel Doğrulama
- Her API endpoint'ine curl/Postman ile istek atma
- Rate limiting'in doğru çalıştığını test etme
- Tarayıcıda tüm sayfaları gezme (landing, app, chat)
- Geri/ileri butonlarının çalıştığını test etme
- Mobil görünüm testi (Chrome DevTools responsive)
- Error Boundary'nin hata durumunda çalıştığını test etme
- LLM analiz akışının çalıştığını test etme (model bağlıysa)

---

## Open Questions

> [!IMPORTANT]
> **Faz önceliği:** Hangi faz(lar)la başlamamı istersiniz? Hepsini sırayla mı uygulayalım, yoksa belirli bir faza mı odaklanalım?

> [!IMPORTANT]
> **Router kütüphanesi:** React Router ekleyelim mi yoksa custom `useRouter` hook ile mi devam edelim? React Router daha sağlam ama bundle size artırır.

> [!WARNING]
> **CSS modülerleştirme yaklaşımı:** Mevcut 24KB styles.css'i CSS Modules mı, yoksa dosya bazlı import mı tercih edersiniz? CSS Modules scope güvenliği sağlar ama mevcut class name'ler değişir.

> [!NOTE]
> **TypeScript geçişi:** Mevcut proje JavaScript. TypeScript'e geçiş yapılsın mı yoksa mevcut JS kalıpları korunsun mu?
