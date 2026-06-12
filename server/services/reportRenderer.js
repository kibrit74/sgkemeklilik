export function renderSampleReport({ serviceType = "ENGELLİ EMEKLİLİK ANALİZİ", fileNames = [] }) {
  const files = fileNames.length > 0 ? fileNames.join(", ") : "Belge adı alınamadı";

  return `# ${serviceType}

## BÖLÜM 1 — ÖZET SONUÇ
Yüklenen belgeler ön kontrole alındı. Başvuru yapılabilirlik durumu, prim ve sağlık kurulu şartları birlikte değerlendirilmelidir.

Sonuç durumu: ARAŞTIRILMALI

## BÖLÜM 2 — SAĞLIK DURUMU DEĞERLENDİRMESİ
Tespit edilen belge adları: ${files}
Yönetmelik Ek-1 karşılığı: Belge metni çıkarımı canlı entegrasyonla netleşecektir.
Uyarı: SGK Sağlık Kurulu son kararı verir, bu analiz ön değerlendirmedir.

## BÖLÜM 3 — SİGORTALILIK DURUMU
Sigorta başlangıcı ve prim gün sayısı hizmet dökümünden okunmalıdır.

## BÖLÜM 4 — YOL HARİTASI
Adım 1: Güncel SGK hizmet dökümünüzü doğrulayın.
Adım 2: Sağlık kurulu raporunuzun tarihini ve kapsamını kontrol edin.
Adım 3: Eksik belge varsa başvurudan önce tamamlayın.

## BÖLÜM 5 — ÖNEMLİ UYARILAR
- Eski raporu olanlar için süre ve yeniden sevk kuralları kontrol edilmelidir.
- SGK farklı karar verebilir; bu rapor ön değerlendirmedir.

## BÖLÜM 6 — YASAL DAYANAK
- 5510 sayılı Kanun md. 28: Engelli emeklilik şartları.
- Maluliyet ve Çalışma Gücü Kaybı Tespiti İşlemleri Yönetmeliği: Sağlık değerlendirmesi.

---
Bu rapor bilgi amaçlıdır, hukuki danışmanlık değildir.
SGK başvurusu yapmadan önce bir sosyal güvenlik uzmanı veya avukatla görüşmenizi öneririz.`;
}
