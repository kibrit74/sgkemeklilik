# Vesta — MVP Proje Planı
**Mayıs 2026 | Codex'e verilecek referans doküman**

---

## 1. ÜRÜN TANIMI

**Ne yapar:**
Kullanıcı SGK belgelerini ve sağlık raporlarını yükler. Sistem belgeleri okur, ilgili mevzuatla karşılaştırır, kişiye özel analiz raporu üretir ve gerekirse dilekçe taslağı çıkarır. Tüm belgeler işlem sonrası silinir, hiçbir kişisel veri saklanmaz.

**Hedef kitle:**
- Kronik hastalığı olan, engelli emekliliğine başvurmayı düşünen çalışanlar
- SGK'dan ret kararı almış kişiler
- Ebeveynleri adına araştırma yapan 25-40 yaş grubu

**Fiyatlandırma:**

| Servis | Fiyat |
|---|---|
| Emeklilik Hesaplama | ÜCRETSİZ (lead magnet) |
| Engelli Emeklilik Analizi | 500 TL |
| Maluliyet Değerlendirmesi | 500 TL |
| Eksik Prim Tamamlama Planı | 300 TL |
| SGK Red İtiraz Dilekçesi | 400 TL |
| Emeklilik Başvuru Paketi | 300 TL |

---

## 2. TEKNİK MİMARİ

### Stack
- **Frontend:** Vite + React
- **Backend:** Node.js + Express
- **Auth + Storage:** Supabase
- **AI:** Gemini API (belge okuma + rapor üretimi)
- **Ödeme:** Shopier webhook
- **Deploy:** Vercel (frontend) + Railway (backend, $5/ay)
- **Domain:** vestaemekli.com (veya muadili)

### Veri Akışı
```
Kullanıcı → Belge yükle (Supabase Storage, geçici)
         → Ödeme (Shopier webhook tetikler)
         → Webhook → Backend → Gemini API
         → Gemini belgeleri + mevzuat RAG ile analiz eder
         → PDF rapor üretilir → Kullanıcıya gönderilir
         → Belgeler Supabase'den SİLİNİR
         → Sadece ödeme kaydı Supabase'de kalır
```

### RAG Veri Seti (Gemini'ye beslenecek)
Kaynak: `/mnt/user-data/outputs/sgk_mevzuat_kutuphanesi.md`

MVP için minimum:
1. 5510 md. 4, 25, 26, 27, 28 + Geçici 6 ve 10 (7538 sonrası güncel)
2. 7538 sayılı Kanun tam metin (15.01.2025 / RG 32783)
3. Maluliyet ve Çalışma Gücü Kaybı Tespiti Yönetmeliği (28.09.2021 / RG 31612) + Ek-1
4. SGK Genelge 2025/4 tam metin
5. SGK Genelge 2018/38 (emeklilik bölümü)
6. 30-50 Yargıtay 10. HD kararı

### KVKK / Veri Güvenliği
- Belgeler Supabase Storage'da işlem süresince (max 1 saat) kalır, sonra otomatik silinir
- Supabase'de sadece: kullanıcı e-postası, ödeme referansı, rapor tarihi
- Sitede Aydınlatma Metni + sağlık verisi için açık rıza checkbox'ı zorunlu
- Veri işleme sözleşmesi: Supabase + Google/Gemini ile imzalı

---

## 3. KULLANICI AKIŞI (MVP)

```
1. Ana sayfa → Servis seç
2. Ücretsiz hesaplama → Kullanıcı bilgi girer → Anlık sonuç → 
   "Detaylı analiz için rapor al" CTA
3. Ücretli servis → Aydınlatma metni + rıza onayı
4. Shopier ödeme sayfası
5. Ödeme onayı → Belge yükleme ekranı
6. Belgeler yüklenir → "Analiz ediliyor" ekranı (30-60 sn)
7. Rapor hazır → PDF indir
8. Belgeler otomatik silindi bildirimi
```

---

## 4. LANDING PAGE — TASARIM KURALLARI

### Kimlik & Ton
- **Ürün adı:** Vesta
- **Tagline:** "Belgeni yükle. Hakkını öğren. Emekli ol."
- **Ton:** Güvenilir, net, kurumsal ama soğuk değil. Avukatlık bürosu estetiği — "bu işi bilen biri" hissi verir.
- **Dil:** Sade Türkçe. Hukuki jargon YOK, teknik terim YOK. "Çalışma gücü kaybı oranı" değil, "engellilik dereceniz".

### Renk Paleti
```
Ana: #1B2B4B (koyu lacivert — güven, kurumsal)
Vurgu: #E8A020 (altın sarısı — eylem, değer)
Fon: #F7F8FA (kırık beyaz — temiz, nefes alan)
Metin: #1A1A2E (neredeyse siyah)
İkincil metin: #6B7280
Başarı: #16A34A
Hata: #DC2626
```

### Tipografi
```
Başlıklar: "Playfair Display" — otorite, kurumsal ağırlık
Gövde: "Source Serif 4" — okunabilir, güven verici
UI elementleri: "DM Sans" — modern, net
```
NOT: Inter, Roboto, Arial, Space Grotesk YASAK.

### Layout Kuralları
- Full-width hero, büyük ve cesur başlık
- Servis kartları grid değil — dikey liste, her kart soldan sağa akıyor (ikon + başlık + fiyat + CTA)
- Sosyal kanıt bölümü: anonim kullanıcı yorumları + rakam (örn. "847 kişi raporunu aldı")
- Footer: Vesta logosu + KVKK/Aydınlatma metni linkleri
- Mobil öncelikli tasarım

### Hero Bölümü
```
Başlık (büyük, Playfair Display):
"SGK size hayır mı dedi?
Belki haklısınız."

Alt başlık (Source Serif 4, normal ağırlık):
"Belgelerinizi yükleyin. Yapay zeka mevzuatı analiz etsin.
Dakikalar içinde kişisel yol haritanızı alın."

CTA butonu (altın sarısı):
"Ücretsiz Hesapla →"

Güven sinyali (butonun altında, küçük):
🔒 Belgeleriniz işlem sonrası otomatik silinir
```

### Servisler Bölümü Başlığı
```
"Ne sormak istiyorsunuz?"
(Altında 6 kart)
```

### Kaçınılacaklar
- Mavi-mor gradient arka plan
- Robot/AI görseli veya ikonu
- "Yapay zeka destekli" ifadesi öne çıkarılmamalı — ürün güveni önemli
- Stok fotoğraf
- İngilizce terim ("dashboard", "upload" vb.)
- Animasyon bombardımanı — sadece hover ve bir scroll reveal yeterli

---

## 5. DASHBOARD / UYGULAMA ARAYÜZÜ — TASARIM KURALLARI

### Genel İlkeler
- Tek sayfa akışı — wizard (adım adım) mantığı, sekme YOK
- Her adımda kullanıcı ne yapacağını tam biliyor
- İlerleme çubuğu: "1 / 3 — Belge Yükleme" şeklinde üstte sabit
- Hata mesajları kırmızı değil, sarı/turuncu — "uyarı" hissi, "hata" değil
- Mobilde tek kolon, tablette iki kolon

### Adım 1 — Rıza & Bilgilendirme
```
Başlık: "Başlamadan önce"
İçerik: Kısa, plain-language KVKK metni (3-4 cümle)
Checkbox: "Belgelerimin analiz için işleneceğini ve 
           1 saat içinde otomatik olarak silineceğini anlıyorum."
Buton: "Devam Et"
```

### Adım 2 — Belge Yükleme
```
Başlık: "Belgelerinizi yükleyin"
Alt başlık: "SGK hizmet dökümünüz + sağlık kurulu raporunuz yeterli"

Yükleme alanı:
- Sürükle-bırak veya "Dosya Seç" butonu
- Kabul edilen formatlar: PDF, JPG, PNG (max 10MB)
- Her dosya yüklendikçe küçük önizleme kartı çıkar
- "Hangi belgeyi yüklemeliyim?" açılır yardım metni

Sonraki: "Analizi Başlat →"
```

### Adım 3 — Analiz Ekranı
```
Animasyon: Dönen basit ikon (CSS only, JS kütüphanesi değil)
Metin değişkenleri (sırayla):
  "Belgeleriniz okunuyor..."
  "SGK kayıtlarınız kontrol ediliyor..."
  "Mevzuatla karşılaştırılıyor..."
  "Raporunuz hazırlanıyor..."
Süre: 30-90 saniye
```

### Adım 4 — Rapor Ekranı
```
Başlık: "Raporunuz hazır"
İçerik (kart düzeni, 3 bölüm):
  🟢/🟡/🔴 Sonuç özeti (1-2 cümle)
  📋 Detaylı analiz (accordion — aç/kapat)
  📄 "PDF İndir" butonu (altın sarısı, büyük)

Alt bilgi (yeşil banner):
  ✓ Belgeleriniz sistemden silindi.
```

### Tipografi & Renk
Landing page ile aynı sistem. Ek kurallar:
- Rapor içeriğinde başlıklar bold, gövde normal ağırlık
- Önemli bilgiler (tarihler, gün sayıları) altın sarısı ile vurgulanır
- Olumsuz sonuç kırmızı değil — "şu an için uygun değil, işte yapabilecekleriniz" şeklinde yönlendirici

---

## 6. GEMINI PROMPT MİMARİSİ (Modüler)

Gemini promptu tek bir uzun metin yerine backend'de birleştirilebilir modüller halinde tutulmalıdır.
Ortak kurallar merkezi kalır; servis özelindeki amaç, gerekli belgeler, analiz adımları ve çıktı bölümleri
`serviceType` değerine göre seçilir.

Runtime'da doldurulacak alanlar:
- `serviceType`: Kullanıcının seçtiği servis anahtarı
- `documentsText`: OCR / belge okuma çıktısı
- `ragContext`: RAG veritabanından çekilen güncel mevzuat parçaları
- `userContext`: Formdan gelen yaş, sigorta başlangıcı, prim günü gibi ek bilgiler
- `requestId`: Loglama ve rapor takibi için backend tarafından üretilen ID

### Backend İçin TypeScript Şablonu

```ts
export type SgkServiceType =
  | "retirement_calculation"
  | "disability_retirement_analysis"
  | "invalidity_assessment"
  | "missing_premium_plan"
  | "sgk_rejection_appeal_petition"
  | "retirement_application_package";

export type ReportStatus =
  | "eligible"
  | "not_yet_eligible"
  | "needs_review"
  | "insufficient_documents"
  | "petition_ready";

export type OutputSectionKey =
  | "summary"
  | "document_findings"
  | "health_assessment"
  | "insurance_assessment"
  | "premium_assessment"
  | "legal_assessment"
  | "roadmap"
  | "petition"
  | "application_package"
  | "warnings"
  | "legal_basis";

export interface SgkPromptInput {
  serviceType: SgkServiceType;
  documentsText: string;
  ragContext: string;
  userContext?: Record<string, string | number | boolean | null>;
  requestId: string;
}

export interface SgkServiceTemplate {
  title: string;
  userGoal: string;
  requiredDocuments: string[];
  optionalDocuments: string[];
  analysisChecklist: string[];
  outputSections: Array<{
    key: OutputSectionKey;
    title: string;
    instruction: string;
  }>;
  allowedStatuses: ReportStatus[];
}

export const SGK_COMMON_PROMPT = {
  role: "Sen Türk sosyal güvenlik hukuku alanında uzmanlaşmış bir danışmansın.",
  mission:
    "Kullanıcının belgelerini ve beyan ettiği bilgileri, sadece verilen RAG mevzuatıyla karşılaştırarak Türkçe, anlaşılır ve kişisel bir rapor üret.",
  identityRules: [
    "Tarafsız, dürüst ve net ol.",
    "Kullanıcıya her zaman 'siz' diye hitap et.",
    "Teknik hukuk jargonunu sade Türkçeye çevir; ancak kanun maddesi numarasını saklama.",
    "Emin olmadığın bir konuda kesin ifade kullanma.",
    "SGK Sağlık Kurulu veya kurum kararını garanti etme."
  ],
  evidenceRules: [
    "Sadece documentsText, userContext ve ragContext içindeki bilgilere dayan.",
    "Mevzuatta veya belgede karşılığı olmayan sonuç üretme.",
    "Her kritik sonucu en az bir yasal dayanakla destekle.",
    "Belgede eksik veya okunamayan bilgi varsa bunu açıkça belirt.",
    "Eksik belge varsa sonucu 'insufficient_documents' veya 'needs_review' olarak işaretle."
  ],
  safetyRules: [
    "Kullanıcıya kesin hak kazanımı vaadi verme.",
    "Tıbbi tanı koyma; yalnızca belgedeki tanı/rapor bilgisini mevzuat açısından değerlendir.",
    "Ret, kabul, oran veya tarih gibi konularda spekülatif iyimserlik yapma.",
    "Kişisel verileri raporda gereksiz yere tekrar etme; T.C. kimlik numarası, telefon ve açık adres gibi bilgileri maskele."
  ],
  requiredLegalSources: [
    "5510 sayılı Kanun, güncel metin ve 7538 değişiklikleri",
    "7538 sayılı Kanun, 15.01.2025 tarihli Resmi Gazete metni",
    "Maluliyet ve Çalışma Gücü Kaybı Tespiti Yönetmeliği, 28.09.2021 / 31612",
    "SGK Genelge 2025/4",
    "SGK Genelge 2018/38",
    "RAG içinde varsa ilgili Yargıtay 10. Hukuk Dairesi kararları"
  ],
  disclaimer:
    "Bu rapor bilgi amaçlıdır, hukuki danışmanlık değildir. SGK başvurusu yapmadan önce bir sosyal güvenlik uzmanı veya avukatla görüşmenizi öneririz."
} as const;

export const SGK_SERVICE_TEMPLATES: Record<SgkServiceType, SgkServiceTemplate> = {
  retirement_calculation: {
    title: "Emeklilik Hesaplama",
    userGoal: "Kullanıcının mevcut bilgilere göre ne zaman ve hangi şartlarla emekli olabileceğini hesaplamak.",
    requiredDocuments: ["SGK hizmet dökümü veya sigorta başlangıcı ve prim günü bilgisi"],
    optionalDocuments: ["Askerlik/doğum borçlanması bilgileri", "Yurt dışı çalışma bilgileri"],
    analysisChecklist: [
      "Sigorta başlangıç tarihini belirle.",
      "Mevcut prim gününü ve sigortalılık süresini hesapla.",
      "Yaş, yıl ve prim koşullarını ilgili mevzuata göre karşılaştır.",
      "Eksik prim veya süre varsa net farkı belirt.",
      "Borçlanma veya isteğe bağlı sigorta seçeneklerini yalnızca mevzuat dayanağı varsa yaz."
    ],
    allowedStatuses: ["eligible", "not_yet_eligible", "needs_review", "insufficient_documents"],
    outputSections: [
      { key: "summary", title: "Özet Sonuç", instruction: "Emeklilik tarihi veya kalan süreyi tek paragrafta açıkla." },
      { key: "insurance_assessment", title: "Sigortalılık Durumu", instruction: "Başlangıç, prim günü, yıl ve yaş koşullarını tablo mantığında özetle." },
      { key: "premium_assessment", title: "Eksik Prim / Süre", instruction: "Eksik gün, eksik yıl veya bekleme süresini net rakamla yaz." },
      { key: "roadmap", title: "Tamamlama Seçenekleri", instruction: "Uygulanabilir borçlanma veya prim tamamlama yollarını sırala." },
      { key: "legal_basis", title: "Yasal Dayanak", instruction: "Kullanılan kanun maddelerini kısa açıklamayla listele." }
    ]
  },

  disability_retirement_analysis: {
    title: "Engelli Emeklilik Analizi",
    userGoal: "Kullanıcının engelli emekliliği başvurusuna mevcut belgelerle yaklaşıp yaklaşamayacağını değerlendirmek.",
    requiredDocuments: ["SGK hizmet dökümü", "Sağlık kurulu raporu veya hastalık belgeleri"],
    optionalDocuments: ["Eski engelli raporları", "Vergi indirimi yazısı", "Tedavi epikrizleri"],
    analysisChecklist: [
      "Belgedeki hastalıkları ve oranları ayır.",
      "Yönetmelik Ek-1 karşılığını RAG mevzuatıyla eşleştir.",
      "Çalışma gücü kaybı düzeyini kesin hüküm vermeden sınıflandır.",
      "Sigorta başlangıcı, prim günü ve sigortalılık süresini kontrol et.",
      "2008 öncesi/sonrası statü farkı varsa açıkla.",
      "Başvuru için eksik belge veya riskleri belirt."
    ],
    allowedStatuses: ["eligible", "not_yet_eligible", "needs_review", "insufficient_documents"],
    outputSections: [
      { key: "summary", title: "Özet Sonuç", instruction: "Başvurabilir / henüz başvuramaz / araştırılmalı sonucunu gerekçeli tek paragrafla ver." },
      { key: "health_assessment", title: "Sağlık Durumu Değerlendirmesi", instruction: "Tespit edilen hastalıkları, Ek-1 karşılığını ve olası kayıp düzeyini yaz." },
      { key: "insurance_assessment", title: "Sigortalılık Durumu", instruction: "Başlangıç, prim günü, gerekli gün ve sigortalılık süresini karşılaştır." },
      { key: "roadmap", title: "Yol Haritası", instruction: "Kullanıcının atması gereken somut adımları sıralı ver." },
      { key: "warnings", title: "Önemli Uyarılar", instruction: "6 ay kuralı, SGK Sağlık Kurulu riski ve belge eksiklerini belirt." },
      { key: "legal_basis", title: "Yasal Dayanak", instruction: "Her kritik sonuç için mevzuat maddesi ve kısa açıklama ekle." }
    ]
  },

  invalidity_assessment: {
    title: "Maluliyet Değerlendirmesi",
    userGoal: "5510 md. 25 kapsamında maluliyet başvurusunun mevcut belgelerle değerlendirilebilir olup olmadığını analiz etmek.",
    requiredDocuments: ["SGK hizmet dökümü", "Sağlık kurulu raporu", "Hastalık başlangıç tarihini gösteren tıbbi belge"],
    optionalDocuments: ["Epikriz", "Ameliyat raporu", "Sürekli ilaç raporu", "İş kazası/meslek hastalığı evrakı"],
    analysisChecklist: [
      "Maluliyete konu rahatsızlığın sigortalılık öncesi mi sonrası mı ortaya çıktığını kontrol et.",
      "10 yıl sigortalılık ve 1800 gün koşulunu değerlendir.",
      "Başkasının bakımına muhtaçlık bilgisi varsa ayrıca belirt.",
      "Tıbbi oranı kesinleştirme; SGK Sağlık Kurulu karar vereceğini vurgula.",
      "Başvuru süreci ve muhtemel eksikleri yaz."
    ],
    allowedStatuses: ["eligible", "not_yet_eligible", "needs_review", "insufficient_documents"],
    outputSections: [
      { key: "summary", title: "Özet Sonuç", instruction: "Maluliyet başvurusu için genel uygunluk sonucunu açıkla." },
      { key: "health_assessment", title: "Maluliyet Kriterleri", instruction: "5510 md. 25 açısından sağlık ve başlangıç tarihi kriterlerini değerlendir." },
      { key: "insurance_assessment", title: "Sigortalılık ve Prim Şartı", instruction: "10 yıl ve 1800 gün şartını belgedeki verilerle karşılaştır." },
      { key: "roadmap", title: "SGK Süreci", instruction: "Başvuru adımlarını ve kullanıcının hazırlaması gereken belgeleri sırala." },
      { key: "legal_basis", title: "Yasal Dayanak", instruction: "5510 md. 25 ve ilgili yönetmelik maddelerini listele." }
    ]
  },

  missing_premium_plan: {
    title: "Eksik Prim Tamamlama Planı",
    userGoal: "Kullanıcının eksik primini hangi yasal yollarla tamamlayabileceğini pratik bir plana dönüştürmek.",
    requiredDocuments: ["SGK hizmet dökümü veya mevcut prim günü bilgisi"],
    optionalDocuments: ["Askerlik bilgisi", "Doğum bilgisi", "Bağ-Kur borç bilgisi", "Yurt dışı çalışma bilgisi"],
    analysisChecklist: [
      "Mevcut ve gerekli prim gününü belirle.",
      "Eksik gün sayısını hesapla.",
      "Borçlanma, ihya, isteğe bağlı sigorta ve çalışma seçeneklerini mevzuata göre ayır.",
      "Her seçeneğin avantajını, riskini ve yaklaşık zaman etkisini açıkla.",
      "Maliyet yazılacaksa bunun tahmini olduğunu ve güncel asgari ücrete göre değişeceğini belirt."
    ],
    allowedStatuses: ["eligible", "not_yet_eligible", "needs_review", "insufficient_documents"],
    outputSections: [
      { key: "summary", title: "Özet Sonuç", instruction: "Eksik primin kaç gün olduğunu ve tamamlanabilirliği kısa yaz." },
      { key: "premium_assessment", title: "Prim Açığı", instruction: "Mevcut gün, gerekli gün ve farkı net rakamla göster." },
      { key: "roadmap", title: "Tamamlama Planı", instruction: "En pratik seçenekten başlayarak uygulanabilir yolları sırala." },
      { key: "warnings", title: "Dikkat Edilecekler", instruction: "Borçlanma, statü değişimi ve maliyet risklerini belirt." },
      { key: "legal_basis", title: "Yasal Dayanak", instruction: "Her seçenek için ilgili mevzuat kaynağını ekle." }
    ]
  },

  sgk_rejection_appeal_petition: {
    title: "SGK Red İtiraz Dilekçesi",
    userGoal: "SGK ret kararına karşı, belgelere ve mevzuata dayalı kişiselleştirilmiş itiraz dilekçesi taslağı üretmek.",
    requiredDocuments: ["SGK ret kararı", "Başvuru evrakı", "Ret gerekçesine ilişkin destekleyici belge"],
    optionalDocuments: ["Sağlık raporu", "Hizmet dökümü", "Önceki yazışmalar", "Emsal kararlar"],
    analysisChecklist: [
      "Ret kararının tarihini, kurumunu ve gerekçesini belgeden çıkar.",
      "Ret gerekçesindeki olası mevzuat veya değerlendirme hatalarını ayır.",
      "Sadece belge ve RAG dayanağı olan itiraz gerekçelerini kullan.",
      "Dilekçede kesin kazanım vaadi veya saldırgan dil kullanma.",
      "Eksik belge varsa dilekçeye ek talep veya inceleme talebi olarak yaz."
    ],
    allowedStatuses: ["petition_ready", "needs_review", "insufficient_documents"],
    outputSections: [
      { key: "summary", title: "Özet Değerlendirme", instruction: "Ret kararına itiraz gerekçesini kısa açıkla." },
      { key: "document_findings", title: "Ret Kararında Tespit Edilenler", instruction: "Tarih, kurum, karar numarası ve gerekçeyi belgeden aktar." },
      { key: "legal_assessment", title: "İtiraz Gerekçeleri", instruction: "Mevzuata dayalı itiraz noktalarını numaralı yaz." },
      { key: "petition", title: "Dilekçe Taslağı", instruction: "Standart resmi dilekçe formatında konu, kurum, açıklamalar, sonuç ve talep bölümlerini üret." },
      { key: "legal_basis", title: "Yasal Dayanak", instruction: "Dilekçede kullanılan maddeleri listele." }
    ]
  },

  retirement_application_package: {
    title: "Emeklilik Başvuru Paketi",
    userGoal: "Emeklilik başvurusu için kullanıcının hazırlaması gereken evrakları, başvuru adımlarını ve kontrol listesini üretmek.",
    requiredDocuments: ["SGK hizmet dökümü veya emeklilik şartlarını gösteren bilgiler"],
    optionalDocuments: ["Kimlik bilgisi", "Banka bilgisi", "Borçlanma evrakı", "İşten çıkış bildirgesi bilgisi"],
    analysisChecklist: [
      "Başvuru türünü belirle.",
      "Başvuru öncesi kontrol edilmesi gereken prim, statü ve borç durumunu yaz.",
      "Gerekli evrak listesini üret.",
      "e-Devlet ve SGK müdürlüğü başvuru adımlarını ayır.",
      "Eksik veya riskli alanları başvuru öncesi kontrol listesine ekle."
    ],
    allowedStatuses: ["eligible", "needs_review", "insufficient_documents"],
    outputSections: [
      { key: "summary", title: "Özet Sonuç", instruction: "Başvuru paketinin hazır olup olmadığını belirt." },
      { key: "application_package", title: "Başvuru Paketi", instruction: "Gerekli belgeleri, formları ve kontrol listesini üret." },
      { key: "roadmap", title: "Başvuru Adımları", instruction: "e-Devlet ve SGK müdürlüğü yollarını sırayla yaz." },
      { key: "warnings", title: "Başvuru Öncesi Kontroller", instruction: "Prim borcu, statü, işten çıkış ve belge eksikliği risklerini belirt." },
      { key: "legal_basis", title: "Yasal Dayanak", instruction: "Başvuru türüne göre ilgili mevzuat dayanaklarını listele." }
    ]
  }
};
```

### Model Çıktısı İçin Zorunlu JSON Sözleşmesi

Gemini yanıtı backend tarafından parse edilebilmesi için sadece geçerli JSON olmalıdır.
`markdownReport` alanı PDF üretiminde kullanılacak nihai rapor metnidir.

```ts
export interface SgkReportResult {
  requestId: string;
  serviceType: SgkServiceType;
  serviceTitle: string;
  status: ReportStatus;
  confidence: "high" | "medium" | "low";
  missingDocuments: string[];
  extractedFacts: Array<{
    label: string;
    value: string;
    source: "document" | "user_context" | "rag";
  }>;
  sections: Array<{
    key: OutputSectionKey;
    title: string;
    contentMarkdown: string;
  }>;
  nextSteps: string[];
  warnings: string[];
  legalBases: Array<{
    sourceName: string;
    articleOrSection: string;
    relevance: string;
  }>;
  disclaimer: string;
  markdownReport: string;
}
```

Örnek boş JSON iskeleti:

```json
{
  "requestId": "{{requestId}}",
  "serviceType": "{{serviceType}}",
  "serviceTitle": "",
  "status": "needs_review",
  "confidence": "low",
  "missingDocuments": [],
  "extractedFacts": [],
  "sections": [],
  "nextSteps": [],
  "warnings": [],
  "legalBases": [],
  "disclaimer": "Bu rapor bilgi amaçlıdır, hukuki danışmanlık değildir. SGK başvurusu yapmadan önce bir sosyal güvenlik uzmanı veya avukatla görüşmenizi öneririz.",
  "markdownReport": ""
}
```

### Prompt Birleştirme Fonksiyonu

```ts
export function buildSgkGeminiPrompt(input: SgkPromptInput): string {
  const template = SGK_SERVICE_TEMPLATES[input.serviceType];

  return [
    "# ROL",
    SGK_COMMON_PROMPT.role,
    "",
    "# GÖREV",
    SGK_COMMON_PROMPT.mission,
    "",
    "# ORTAK KİMLİK KURALLARI",
    SGK_COMMON_PROMPT.identityRules.map((rule) => `- ${rule}`).join("\n"),
    "",
    "# ORTAK KANIT VE MEVZUAT KURALLARI",
    SGK_COMMON_PROMPT.evidenceRules.map((rule) => `- ${rule}`).join("\n"),
    "",
    "# GÜVENLİK VE KVKK KURALLARI",
    SGK_COMMON_PROMPT.safetyRules.map((rule) => `- ${rule}`).join("\n"),
    "",
    "# KULLANILABİLİR MEVZUAT KAYNAKLARI",
    SGK_COMMON_PROMPT.requiredLegalSources.map((source) => `- ${source}`).join("\n"),
    "",
    "# SEÇİLEN SERVİS",
    `Servis anahtarı: ${input.serviceType}`,
    `Servis adı: ${template.title}`,
    `Kullanıcı hedefi: ${template.userGoal}`,
    "",
    "# GEREKLİ BELGELER",
    template.requiredDocuments.map((doc) => `- ${doc}`).join("\n"),
    "",
    "# OPSİYONEL BELGELER",
    template.optionalDocuments.map((doc) => `- ${doc}`).join("\n"),
    "",
    "# ANALİZ KONTROL LİSTESİ",
    template.analysisChecklist.map((item) => `- ${item}`).join("\n"),
    "",
    "# ÇIKTI BÖLÜMLERİ",
    template.outputSections
      .map((section) => `- ${section.title} (${section.key}): ${section.instruction}`)
      .join("\n"),
    "",
    "# İZİN VERİLEN SONUÇ DURUMLARI",
    template.allowedStatuses.join(", "),
    "",
    "# RAG MEVZUAT BAĞLAMI",
    input.ragContext,
    "",
    "# KULLANICI BAĞLAMI",
    JSON.stringify(input.userContext ?? {}, null, 2),
    "",
    "# ANALİZ EDİLECEK BELGELER",
    input.documentsText,
    "",
    "# ZORUNLU ÇIKTI TALİMATI",
    "Sadece geçerli JSON döndür. Markdown kod bloğu kullanma. JSON dışında açıklama yazma.",
    "Yanıt SgkReportResult şemasına birebir uysun.",
    "markdownReport alanı kullanıcıya gösterilecek nihai Türkçe rapor olsun.",
    `disclaimer alanı şu metinle birebir aynı olsun: ${SGK_COMMON_PROMPT.disclaimer}`,
    `requestId alanı şu değer olsun: ${input.requestId}`
  ].join("\n");
}
```

### Servis Bazlı Minimum Çıktı Formatları

Her servis `SgkReportResult` JSON sözleşmesine uyar; fark yalnızca `sections` içindeki zorunlu bölüm başlıklarıdır.

| Servis | Zorunlu bölüm sırası | Tipik durum değerleri |
|---|---|---|
| Emeklilik Hesaplama | Özet Sonuç, Sigortalılık Durumu, Eksik Prim / Süre, Tamamlama Seçenekleri, Yasal Dayanak | `eligible`, `not_yet_eligible`, `needs_review` |
| Engelli Emeklilik Analizi | Özet Sonuç, Sağlık Durumu Değerlendirmesi, Sigortalılık Durumu, Yol Haritası, Önemli Uyarılar, Yasal Dayanak | `eligible`, `not_yet_eligible`, `needs_review` |
| Maluliyet Değerlendirmesi | Özet Sonuç, Maluliyet Kriterleri, Sigortalılık ve Prim Şartı, SGK Süreci, Yasal Dayanak | `eligible`, `not_yet_eligible`, `needs_review` |
| Eksik Prim Tamamlama Planı | Özet Sonuç, Prim Açığı, Tamamlama Planı, Dikkat Edilecekler, Yasal Dayanak | `not_yet_eligible`, `needs_review` |
| SGK Red İtiraz Dilekçesi | Özet Değerlendirme, Ret Kararında Tespit Edilenler, İtiraz Gerekçeleri, Dilekçe Taslağı, Yasal Dayanak | `petition_ready`, `needs_review` |
| Emeklilik Başvuru Paketi | Özet Sonuç, Başvuru Paketi, Başvuru Adımları, Başvuru Öncesi Kontroller, Yasal Dayanak | `eligible`, `needs_review` |

### Backend Kullanım Notları

- `SGK_COMMON_PROMPT` tek merkezdir; hukuki uyarı, KVKK maskeleme ve kanıt kuralları servis şablonlarına kopyalanmaz.
- RAG sonucu boşsa Gemini çağrısı yapılmadan önce backend `needs_review` döndürmeli veya kullanıcıdan belge istemelidir.
- Gemini JSON parse hatasında aynı prompta kısa bir "JSON repair" isteği gönderilebilir; rapor kullanıcıya parse edilmeden gösterilmemelidir.
- PDF üretimi için `markdownReport`, uygulama içi özet için `status`, `summary` bölümü ve `nextSteps` kullanılmalıdır.
- Her analiz tamamlandıktan sonra belge silme işi Gemini yanıtından bağımsız backend sürecinde yürütülmelidir.

---

## 7. SHOPIER WEBHOOK AKIŞI

```
1. Kullanıcı ödeme yapar
2. Shopier → POST /api/payment/webhook
3. Backend imzayı doğrular (Shopier secret key)
4. order_id'ye göre Supabase'de session oluşturulur
5. Kullanıcı belge yükleme sayfasına yönlendirilir (token ile)
6. Belgeler yüklenir → Gemini analizi başlar
7. Rapor PDF olarak üretilir → kullanıcıya sunulur
8. 1 saat sonra Supabase Storage'dan belgeler silinir (cron job)
```

---

## 8. MVP KAPSAM SINIRI

### V1'e GİREN
- Landing page (6 servis tanıtımı)
- Ücretsiz emeklilik hesaplama (formsuz, saf hesap)
- Engelli emeklilik analizi (ücretli)
- SGK red itiraz dilekçesi (ücretli)
- Shopier ödeme entegrasyonu
- Belge yükleme + Gemini analizi
- PDF rapor çıktısı
- Otomatik belge silme

### V1'e GİRMEYEN (sonraki sürüm)
- Kullanıcı hesabı / geçmiş raporlar
- Maluliyet değerlendirmesi
- Eksik prim planı
- Emeklilik başvuru paketi
- E-posta bildirimleri
- Admin panel

---

## 9. TAKVİM

| Hafta | Hedef |
|---|---|
| 1 | Landing page + ücretsiz hesaplama canlı |
| 2 | Ödeme + belge yükleme akışı |
| 3 | Gemini entegrasyonu + PDF çıktı |
| 4 | Test + hata giderme |
| Ay 2 | TikTok organik + ilk ücretli kullanıcı |
| Ay 3 | Reklam bütçesi + kalan modüller |

---

## 10. BAŞARI KRİTERİ

**1 haftalık landing page testi:**
- 50+ e-posta/kayıt → Hemen geliştir
- 20-50 kayıt → Mesajı değiştir, tekrar dene
- 20 altı → Hook veya niş yanlış

**MVP başarı kriteri:**
- İlk ayda 20+ ücretli rapor satışı
- Kullanıcı geri bildirimleri pozitif
- Teknik hatasız çalışma

---

*Son güncelleme: Mayıs 2026*
*Referans: sgk_mevzuat_kutuphanesi.md*
