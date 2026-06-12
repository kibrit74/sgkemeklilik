# Vesta — SGK Emeklilik Asistanı

## Proje Tanımı
Vesta, SGK belgelerini ve sağlık raporlarını analiz ederek kişiye özel emeklilik ön değerlendirmesi yapan bir web platformudur. Kullanıcılar belgelerini yükler, sistem Gemini AI ile belgeleri mevzuatla karşılaştırır ve kişisel rapor üretir. **Tüm belgeler işlem sonrası otomatik silinir, kişisel veri saklanmaz.**

## Hedef Kitle
- Kronik hastalığı olan, engelli emekliliğine başvurmayı düşünen çalışanlar
- SGK'dan ret kararı almış kişiler
- Ebeveynleri adına araştırma yapan 25-40 yaş grubu

## Teknik Mimari

### Stack
| Katman | Teknoloji |
|---|---|
| Frontend | Vite 7 + React 19 |
| Backend | Node.js + Express 5 |
| AI/LLM | Gemini API (Vertex AI / Google AI / OpenAI fallback) |
| Stil | Vanilla CSS (Tailwind YOK) |
| Ödeme | Shopier webhook (planlanıyor) |
| Auth | Google OAuth (LLM erişimi için) |
| PDF | PDFKit |
| Test | Node.js built-in test runner + Playwright |
| Deploy | Vercel (frontend) + Railway (backend) — planlanıyor |

### Dizin Yapısı
```
sgkemekli/
├── server/                    # Backend (Express API)
│   ├── index.js               # Ana sunucu, tüm route'lar
│   └── services/              # İş mantığı servisleri
│       ├── analysisPrompt.js  # Gemini analiz prompt'u
│       ├── chatAssistant.js   # Sohbet motoru (kategorize + yanıt)
│       ├── chatProfile.js     # Kullanıcı profili çıkarımı
│       ├── documentRetention.js # Belge saklama süresi (1 saat)
│       ├── fixtureCatalog.js  # Test belge kataloğu
│       ├── llmAnalysis.js     # LLM entegrasyonu (Vertex AI, Gemini, OpenAI)
│       ├── mevzuatContext.js  # Mevzuat RAG bağlamı oluşturma
│       ├── mevzuatRag.js      # Kategori bazlı mevzuat dosya eşleme
│       ├── payment.js         # Ödeme webhook doğrulama
│       └── reportRenderer.js  # Örnek rapor şablonu
├── src/                       # Frontend (React)
│   ├── App.jsx                # Tüm sayfalar tek dosyada (802 satır!)
│   ├── main.jsx               # React mount noktası
│   ├── styles.css             # Tüm stiller (24KB)
│   └── lib/
│       └── retirementCalculator.js # Engelli emeklilik hesaplama
├── mevzuat/                   # RAG veri seti (Türk mevzuatı)
│   ├── kanunlar/              # 5510, 7538, 7438, 506 vb.
│   ├── yonetmelikler/         # Maluliyet yönetmeliği vb.
│   ├── genelgeler/            # SGK genelgeleri
│   ├── kararlar/              # Yargıtay kararları
│   ├── usuller/               # SGK ret itiraz süreci
│   └── kaynak_indeksi.md      # Ana mevzuat indeksi
├── fixtures/                  # Sahte test belgeleri (PDF)
├── tests/                     # 14 test dosyası
├── scripts/                   # Yardımcı betikler
├── public/                    # Statik varlıklar (logo SVG)
└── output/qa/                 # QA çıktıları
```

### API Endpoint'leri
| Yöntem | Endpoint | Açıklama |
|---|---|---|
| GET | `/api/health` | Sağlık kontrolü |
| POST | `/api/retirement/calculate` | Emeklilik hesaplama |
| POST | `/api/payment/webhook` | Shopier ödeme webhook |
| POST | `/api/documents` | Belge yükleme (multer) |
| POST | `/api/analysis/start` | Mevzuat tabanlı ön analiz |
| POST | `/api/chat` | LLM sohbet endpoint |
| POST | `/api/llm/analyze` | Tam LLM analizi |
| GET | `/api/reports/:token.pdf` | PDF rapor indirme |
| POST | `/api/documents/cleanup` | Süresi dolmuş belge temizliği |
| GET | `/api/fixtures` | Test belge kataloğu |
| GET | `/auth/google` | Google OAuth başlatma |
| GET | `/auth/google/callback` | Google OAuth callback |

### Frontend Sayfaları
| Sayfa | Path | Açıklama |
|---|---|---|
| Landing | `/` | Tanıtım, servisler, süreç açıklaması |
| Hesaplama | `/app` | LLM emeklilik analizi (form + belge yükleme) |
| Sohbet | `/chat` | Vesta'ya Sor (LLM sohbet arayüzü) |

### RAG Sistemi
Mevzuat dosyaları `mevzuat/` dizininde markdown olarak tutulur. Kategorilere göre ilgili dosyalar seçilir:
- `engelli_emeklilik`: 5510 md.28, 7538, Ek-1, SGK Genelge 2025/4
- `normal_emeklilik`: 5510 md.28, 506 Geçici 81, EYT 7438
- `maluliyet`: 5510 md.25-27, Maluliyet Yönetmeliği Ek-1
- `prim_borc`: 5510 md.41, md.88-89, Yapılandırma
- `itiraz_dilekcesi`: SGK ret itiraz süreci
- `genel`: 5510 md.28, eski kanunlar geçiş

### LLM Sağlayıcı Öncelik Sırası
1. Vertex AI (Google Cloud)
2. Gemini API Key
3. Google AI OAuth
4. OpenAI (fallback)

## Tasarım Sistemi

### Renk Paleti
```css
--clr-navy: hsl(218, 47%, 20%)   /* Ana: koyu lacivert — güven */
--clr-gold: hsl(37, 80%, 52%)    /* Vurgu: altın sarısı — eylem */
--clr-paper: hsl(220, 20%, 97%)  /* Fon: kırık beyaz */
--clr-ink: hsl(240, 22%, 13%)    /* Metin: neredeyse siyah */
--clr-muted: hsl(220, 8%, 46%)   /* İkincil metin */
--clr-success: hsl(142, 72%, 37%) /* Başarı */
--clr-danger: hsl(0, 72%, 51%)   /* Hata */
```

### Tipografi
- **Başlıklar:** Playfair Display (otorite, kurumsal)
- **Gövde:** Source Serif 4 (okunabilir, güven verici)
- **UI:** DM Sans (modern, net)
- ⛔ Inter, Roboto, Arial, Space Grotesk **YASAK**

### Tasarım İlkeleri
- Avukatlık bürosu estetiği — "bu işi bilen biri" hissi
- Hukuki jargon YOK, sade Türkçe
- Mavi-mor gradient, robot/AI görseli, stok fotoğraf **YASAK**
- Mobil öncelikli tasarım
- Minimal animasyon (sadece hover + scroll reveal)

## Çalıştırma

```bash
# Tüm bağımlılıkları yükle
npm install

# Backend + Frontend birlikte başlat
npm run dev:all

# Sadece frontend
npm run dev

# Sadece backend
npm run server

# Testleri çalıştır
npm test

# Production build
npm run build
```

### Çevre Değişkenleri (.env)
```
GOOGLE_CLOUD_PROJECT     # Google Cloud proje ID'si
GEMINI_MODEL             # Kullanılacak Gemini modeli
GEMINI_FLASH_MODEL       # Hızlı kategorileme modeli
APP_URL                  # Backend URL (varsayılan: http://localhost:8200)
PORT                     # Backend portu (varsayılan: 8200)
GOOGLE_CLIENT_ID         # Google OAuth client ID
GOOGLE_CLIENT_SECRET     # Google OAuth client secret
GOOGLE_REFRESH_TOKEN     # OAuth refresh token (otomatik ayarlanır)
SESSION_SECRET           # Oturum güvenlik anahtarı
SHOPIER_SECRET           # Shopier webhook doğrulama anahtarı
```

## Fiyatlandırma Modeli

| Servis | Fiyat |
|---|---|
| Emeklilik Hesaplama | ÜCRETSİZ |
| Engelli Emeklilik Analizi | 500 TL |
| Maluliyet Değerlendirmesi | 500 TL |
| Eksik Prim Tamamlama Planı | 300 TL |
| SGK Red İtiraz Dilekçesi | 400 TL |
| Emeklilik Başvuru Paketi | 300 TL |

## Mevcut Durum (MVP)
- ✅ Landing page (servis tanıtımı)
- ✅ Ücretsiz emeklilik hesaplama (engelli emeklilik)
- ✅ LLM sohbet arayüzü (Vesta'ya Sor)
- ✅ Belge yükleme + LLM analizi
- ✅ PDF rapor çıktısı (basit)
- ✅ Mevzuat RAG sistemi
- ✅ Otomatik belge silme (1 saat)
- ✅ Google OAuth (LLM erişimi)
- ⏳ Shopier ödeme entegrasyonu
- ⏳ Veritabanı (Supabase planlanıyor)
- ⏳ Kullanıcı hesabı / geçmiş raporlar
- ⏳ Normal emeklilik hesaplama (detaylı)
- ⏳ E-posta bildirimleri
- ⏳ Admin panel
- ⏳ KVKK / Aydınlatma metni sayfaları

## Önemli Notlar
- Bu uygulama **hukuki danışmanlık** değildir, bilgi amaçlı ön değerlendirmedir
- KVKK uyumu kritiktir — sağlık verisi için açık rıza zorunlu
- Belgeler işlem sonrası otomatik silinir
- Tüm mevzuat verileri Türkçe markdown formatındadır
