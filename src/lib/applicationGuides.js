export const EDEVLET_APPLICATION_URL = "https://www.turkiye.gov.tr/sgk-tahsis-talep-taahhut-beyan?yeni=Basvuru";

const commonApplicationDocuments = [
  "T.C. kimlik bilgileri ve e-Devlet giriş yöntemi",
  "Gelir / Aylık / Ödenek Talep Belgesi",
  "SGK Tescil ve Hizmet Dökümü",
  "Banka/IBAN ve güncel iletişim bilgileri",
];

const sgkApplicationAuthorities = [
  "e-Devlet Kapısı üzerinden SGK Gelir, Aylık, Ödenek Talep Belgesi hizmeti",
  "SGK il/merkez müdürlüğü",
];

const healthReportAuthorities = [
  "SGK sevk yazısında belirtilen sağlık kuruluşu",
  "Sağlık Bakanlığı eğitim ve araştırma hastaneleri",
  "devlet üniversite hastaneleri",
  "SGK sağlık kurulları nihai çalışma gücü kaybı değerlendirmesi",
];

export const applicationGuides = [
  {
    id: "normal-eyt",
    title: "Normal/EYT",
    applicationType: "Normal/EYT",
    officialSelection: "Tahsis talep türünde Yaşlılık Aylığı seçilir.",
    summary: "Prim, yaş ve sigorta başlangıcı şartları tamamlandıysa resmi tahsis başvurusu bu akıştan yapılır.",
    checklist: [
      "SGK hizmet dökümünüzü kontrol edin.",
      "e-Devlet giriş yönteminizi hazır edin.",
      "Banka/IBAN ve iletişim bilgilerinizi güncelleyin.",
      "Başvuru sonunda evrak numarası veya barkod bilgisini kaydedin.",
    ],
    requiredDocuments: [
      ...commonApplicationDocuments,
      "Varsa askerlik, doğum veya yurtdışı borçlanması ödeme/başvuru bilgileri",
      "Varsa önceki tahsis başvurusu veya SGK yazışması",
    ],
    reportAuthorities: sgkApplicationAuthorities,
    authorityNote: "Normal/EYT başvurusunda sağlık kurulu raporu çoğu dosyada gerekmez; resmi tahsis başvurusu SGK/e-Devlet üzerinden yapılır.",
    warning: "EYT başvuruları da yaşlılık aylığı tahsis talebi üzerinden ilerler.",
  },
  {
    id: "engelli",
    title: "Engelli emeklilik",
    applicationType: "Engelli emeklilik",
    officialSelection: "Tahsis talebinde Yaşlılık Aylığı akışı kullanılır; engellilik belgeleri ayrıca önem taşır.",
    summary: "Engellilik/çalışma gücü kaybı değerlendirmesi için rapor, vergi indirimi veya kurum yazışmaları kontrol edilmelidir.",
    checklist: [
      "Sağlık kurulu raporu veya ilgili kurum yazısını hazır edin.",
      "Sigorta başlangıcı, prim günü ve kapsam bilgisini kontrol edin.",
      "Başvuru öncesi Vesta analiz raporundaki riskleri gözden geçirin.",
      "Başvuru çıktısını geçici analiz için yükleyip takip kartı oluşturun.",
    ],
    requiredDocuments: [
      ...commonApplicationDocuments,
      "Engelli sağlık kurulu raporu veya çalışma gücü kaybı değerlendirmesine konu sağlık belgeleri",
      "Varsa vergi indirimi yazısı, eski raporlar, epikrizler ve tetkik sonuçları",
      "Varsa SGK sevk yazısı veya Kurum Sağlık Kurulu yazışması",
    ],
    reportAuthorities: healthReportAuthorities,
    authorityNote: "Raporu hastane düzenler; emeklilik bakımından esas değerlendirmeyi SGK sağlık kurulu ve SGK tahsis birimi yapar.",
    warning: "Resmi karar SGK ve yetkili sağlık/kurum değerlendirmesiyle oluşur.",
  },
  {
    id: "malulen",
    title: "Malulen emeklilik",
    applicationType: "Malulen emeklilik",
    officialSelection: "e-Devlet ekranında Malullük Aylığı seçeneği varsa onu seçin; emin değilseniz SGK veya ALO 170 ile doğrulayın.",
    summary: "Malulen emeklilikte sağlık sevki, çalışma gücü kaybı ve SGK değerlendirmesi belirleyicidir.",
    checklist: [
      "Maluliyet değerlendirmesine konu sağlık belgelerinizi hazırlayın.",
      "Çalışma gücü kaybı ve sevk sürecine ilişkin notları toplayın.",
      "e-Devlet ekranındaki aylık türü seçeneklerini dikkatle kontrol edin.",
      "Tereddütte başvuruyu tamamlamadan SGK/ALO 170 doğrulaması alın.",
    ],
    requiredDocuments: [
      ...commonApplicationDocuments,
      "SGK sevk yazısı",
      "Sağlık kurulu raporu, epikriz, tetkik ve tedavi belgeleri",
      "Varsa ilk işe giriş sağlık raporu ve önceki maluliyet/iş gücü kaybı kararları",
    ],
    reportAuthorities: healthReportAuthorities,
    authorityNote: "Maluliyet raporu için çoğunlukla SGK sevki gerekir; sevk yazısında belirtilen yetkili sağlık kuruluşunda rapor düzenlenir.",
    warning: "Yanlış aylık türü seçimi süreci uzatabilir.",
  },
  {
    id: "eksik-prim",
    title: "Eksik prim",
    applicationType: "Eksik prim/tamamlama",
    officialSelection: "Bu bir doğrudan emeklilik başvurusu değildir; önce eksik gün veya borçlanma planı netleştirilir.",
    summary: "Askerlik, doğum, yurtdışı veya diğer borçlanma ihtimalleri değerlendirilmeden tahsis başvurusu yapılmamalıdır.",
    checklist: [
      "Eksik prim gününüzü ve hangi dönemden kaynaklandığını belirleyin.",
      "Borçlanma imkanı varsa ilgili gün ve maliyet bilgisini not edin.",
      "Prim tamamlanmadan tahsis başvurusu yapılırsa ret riski olduğunu dikkate alın.",
      "Plan netleşince resmi başvuru veya ilgili SGK işlemi için takip kartı açın.",
    ],
    requiredDocuments: [
      "SGK Tescil ve Hizmet Dökümü",
      "Eksik günlere ilişkin işyeri, bordro, hizmet veya mahkeme/tespit belgeleri",
      "Varsa askerlik, doğum, yurtdışı borçlanması başvuru ve ödeme belgeleri",
      "Varsa hizmet birleştirme veya ihya evrakı",
    ],
    reportAuthorities: [
      "SGK il/merkez müdürlüğü",
      "e-Devlet üzerinden ilgili borçlanma veya hizmet sorgulama hizmetleri",
      "Gerekiyorsa işveren, arşiv, mahkeme veya ilgili kamu kurumu kayıtları",
    ],
    authorityNote: "Eksik prim dosyasında rapor düzenleyen tek bir sağlık kurumu yoktur; amaç eksik günün kaynağını belgeleyip SGK işlemine hazır hale gelmektir.",
    warning: "Önce tamamlama planı, sonra resmi tahsis başvurusu daha güvenli ilerler.",
  },
  {
    id: "ret-itiraz",
    title: "SGK ret/itiraz",
    applicationType: "SGK ret/itiraz",
    officialSelection: "Bu akış yeni emeklilik başvurusu değil; ret kararına karşı dilekçe ve evrak takibi hazırlığıdır.",
    summary: "Ret gerekçesi, tebliğ tarihi ve süreler netleştirilerek itiraz dilekçesi hazırlanmalıdır.",
    checklist: [
      "SGK ret kararını ve tebliğ tarihini kaydedin.",
      "Ret gerekçesindeki mevzuat ve eksik belge noktalarını çıkarın.",
      "İtiraz dilekçesini hazırlayıp resmi teslim/evrak kayıt sürecini izleyin.",
      "DYS veya e-Devlet evrak takip bilgisini takip kartına ekleyin.",
    ],
    requiredDocuments: [
      "SGK ret/red kararı ve tebliğ tarihi",
      "İlk başvuru çıktısı, evrak numarası veya barkod",
      "SGK Tescil ve Hizmet Dökümü",
      "İtiraz gerekçesini destekleyen rapor, hizmet, ödeme, borçlanma veya yazışma belgeleri",
      "Hazırlanan itiraz dilekçesi",
    ],
    reportAuthorities: [
      "SGK il/merkez müdürlüğü evrak birimi",
      "SGK ilgili tahsis veya sağlık kurulu birimi",
      "Sağlık raporu gerekiyorsa SGK sevk yazısında belirtilen sağlık kuruluşu",
    ],
    authorityNote: "İtirazda raporu doğrudan Vesta vermez; Vesta taslak ve kontrol desteği sağlar, resmi değerlendirme SGK ve ilgili yetkili kurul tarafından yapılır.",
    warning: "Süre kaçırmamak için tebliğ tarihini mutlaka not edin.",
  },
];

export function getApplicationGuide(id) {
  return applicationGuides.find((guide) => guide.id === id) || applicationGuides[0];
}
