import PDFDocument from "pdfkit";
import { createWriteStream, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const outputDir = resolve("fixtures");
mkdirSync(outputDir, { recursive: true });

const fontCandidates = [
  "C:/Windows/Fonts/arial.ttf",
  "C:/Windows/Fonts/calibri.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
  "/System/Library/Fonts/Supplemental/Arial.ttf",
];
const regularFontPath = fontCandidates.find((path) => existsSync(path));

const person = {
  name: "Mustafa Yılmaz",
  id: "TEST-0001",
  birthDate: "12.06.1982",
  fatherName: "Ahmet",
  motherName: "Emine",
};

const fixtures = [
  serviceDocument({
    id: "test-hizmet-dokumu-yeter-4a",
    fileName: "test-hizmet-dokumu-yeter-4a.pdf",
    title: "T.C. SOSYAL GÜVENLİK KURUMU TESCİL VE HİZMET DÖKÜMÜ",
    serviceType: "Engelli emeklilik analizi",
    summary: "Test belgesi: Barkodlu SGK Tescil ve Hizmet Dökümü. Kapsam 4A, ilk tescil 15.01.2010, toplam 4680 prim günü. Hizmet süresi ve prim günleri yeterli senaryo.",
    registrationDate: "15.01.2010",
    insuranceType: "4A (SSK)",
    totalDays: 4680,
    status: "Aktif",
    rows: [
      row("2010", 330, "İstanbul SGİM", "Ofis destek elemanı"),
      row("2011", 360, "İstanbul SGİM", "Ofis destek elemanı"),
      row("2012", 360, "İstanbul SGİM", "Veri giriş elemanı"),
      row("2013", 360, "Ankara SGİM", "Veri giriş elemanı"),
      row("2014", 360, "Ankara SGİM", "Muhasebe yardımcısı"),
      row("2015", 360, "Ankara SGİM", "Muhasebe yardımcısı"),
      row("2016", 360, "Kocaeli SGİM", "Büro personeli"),
      row("2017", 360, "Kocaeli SGİM", "Büro personeli"),
      row("2018", 360, "Kocaeli SGİM", "Büro personeli"),
      row("2019", 360, "Kocaeli SGİM", "İdari işler"),
      row("2020", 360, "Kocaeli SGİM", "İdari işler"),
      row("2021", 360, "İstanbul SGİM", "İdari işler"),
      row("2022", 360, "İstanbul SGİM", "İdari işler"),
      row("2023", 330, "İstanbul SGİM", "İdari işler"),
    ],
  }),
  serviceDocument({
    id: "test-hizmet-dokumu-eksik-prim-4a",
    fileName: "test-hizmet-dokumu-eksik-prim-4a.pdf",
    title: "T.C. SOSYAL GÜVENLİK KURUMU TESCİL VE HİZMET DÖKÜMÜ",
    serviceType: "Engelli emeklilik analizi",
    summary: "Test belgesi: Barkodlu SGK Tescil ve Hizmet Dökümü. Kapsam 4A, ilk tescil 20.05.2012, toplam 3200 prim günü. Prim günü eksik senaryo.",
    registrationDate: "20.05.2012",
    insuranceType: "4A (SSK)",
    totalDays: 3200,
    status: "Aktif",
    rows: [
      row("2012", 220, "İzmir SGİM", "Satış danışmanı"),
      row("2013", 360, "İzmir SGİM", "Satış danışmanı"),
      row("2014", 360, "İzmir SGİM", "Satış temsilcisi"),
      row("2015", 300, "İzmir SGİM", "Satış temsilcisi"),
      row("2016", 360, "Muğla SGİM", "Ön muhasebe"),
      row("2017", 360, "Muğla SGİM", "Ön muhasebe"),
      row("2018", 360, "Muğla SGİM", "Ön muhasebe"),
      row("2019", 300, "İstanbul SGİM", "Büro personeli"),
      row("2020", 300, "İstanbul SGİM", "Büro personeli"),
      row("2021", 280, "İstanbul SGİM", "Büro personeli"),
    ],
  }),
  serviceDocument({
    id: "test-hizmet-dokumu-yeter-4b",
    fileName: "test-hizmet-dokumu-yeter-4b.pdf",
    title: "T.C. SOSYAL GÜVENLİK KURUMU 4B TESCİL VE HİZMET DÖKÜMÜ",
    serviceType: "Eksik prim tamamlama planı",
    summary: "Test belgesi: Barkodlu 4B hizmet dökümü. Kapsam 4B, ilk tescil 01.09.2008, toplam 5400 prim günü. Hizmet yeterli 4B senaryosu.",
    registrationDate: "01.09.2008",
    insuranceType: "4B (Bağ-Kur)",
    totalDays: 5400,
    status: "Aktif",
    rows: [
      row("2008", 120, "Ankara SGİM", "Bakkal / esnaf"),
      row("2009", 360, "Ankara SGİM", "Bakkal / esnaf"),
      row("2010", 360, "Ankara SGİM", "Bakkal / esnaf"),
      row("2011", 360, "Ankara SGİM", "Bakkal / esnaf"),
      row("2012", 360, "Ankara SGİM", "Bakkal / esnaf"),
      row("2013", 360, "Ankara SGİM", "Bakkal / esnaf"),
      row("2014", 360, "Ankara SGİM", "Ticari işletme"),
      row("2015", 360, "Ankara SGİM", "Ticari işletme"),
      row("2016", 360, "Ankara SGİM", "Ticari işletme"),
      row("2017", 360, "Ankara SGİM", "Ticari işletme"),
      row("2018", 360, "Ankara SGİM", "Ticari işletme"),
      row("2019", 360, "Ankara SGİM", "Ticari işletme"),
      row("2020", 360, "Ankara SGİM", "Ticari işletme"),
      row("2021", 360, "Ankara SGİM", "Ticari işletme"),
      row("2022", 240, "Ankara SGİM", "Ticari işletme"),
    ],
  }),
  serviceDocument({
    id: "test-hizmet-dokumu-eksik-sure-4a",
    fileName: "test-hizmet-dokumu-eksik-sure-4a.pdf",
    title: "T.C. SOSYAL GÜVENLİK KURUMU TESCİL VE HİZMET DÖKÜMÜ",
    serviceType: "Engelli emeklilik analizi",
    summary: "Test belgesi: Barkodlu SGK Tescil ve Hizmet Dökümü. Kapsam 4A, ilk tescil 10.02.2018, toplam 2520 prim günü. Hizmet süresi ve prim günü eksik senaryo.",
    registrationDate: "10.02.2018",
    insuranceType: "4A (SSK)",
    totalDays: 2520,
    status: "Aktif",
    rows: [
      row("2018", 300, "Bursa SGİM", "Çağrı merkezi elemanı"),
      row("2019", 360, "Bursa SGİM", "Çağrı merkezi elemanı"),
      row("2020", 300, "Bursa SGİM", "Çağrı merkezi elemanı"),
      row("2021", 360, "İstanbul SGİM", "Müşteri temsilcisi"),
      row("2022", 360, "İstanbul SGİM", "Müşteri temsilcisi"),
      row("2023", 360, "İstanbul SGİM", "Müşteri temsilcisi"),
      row("2024", 360, "İstanbul SGİM", "Müşteri temsilcisi"),
      row("2025", 120, "İstanbul SGİM", "Müşteri temsilcisi"),
    ],
  }),
  rejectionDocument({
    id: "test-sgk-red-karari-prim-eksik",
    fileName: "test-sgk-red-karari-prim-eksik.pdf",
    title: "T.C. SOSYAL GÜVENLİK KURUMU BAŞKANLIĞI TAHSİS TALEBİ RED KARARI",
    serviceType: "SGK red itiraz ön analizi",
    summary: "Test belgesi: SGK engelli emekliliği red kararı. Ret gerekçesi prim ödeme gün sayısının ve sigortalılık süresinin eksik olması.",
    decisionDate: "18.04.2026",
    decisionNo: "SGK-TEST-RED-PRIM",
    reason: "5510 sayılı Kanun madde 28 kapsamında yapılan yaşlılık aylığı tahsis talebi incelenmiş; Kurum kayıtlarında 3200 prim ödeme günü bulunduğu, gerekli sigortalılık süresi ve prim gün koşullarının tamamlanmadığı anlaşıldığından talebin reddine karar verilmiştir.",
    nextStep: "Karara karşı tebliğ tarihinden itibaren Kurum kayıtlarının düzeltilmesi veya eksik hizmetlerin belgelenmesi amacıyla ilgili sosyal güvenlik merkezine başvuru yapılabilir.",
  }),
  rejectionDocument({
    id: "test-sgk-red-karari-rapor-dusuk",
    fileName: "test-sgk-red-karari-rapor-dusuk.pdf",
    title: "T.C. SOSYAL GÜVENLİK KURUMU BAŞKANLIĞI ENGELLİ EMEKLİLİĞİ RED KARARI",
    serviceType: "SGK red itiraz ön analizi",
    summary: "Test belgesi: SGK engelli emekliliği red kararı. Ret gerekçesi sağlık kurulu rapor oranının sınır altında kalması.",
    decisionDate: "07.05.2026",
    decisionNo: "SGK-TEST-RED-RAPOR",
    reason: "Kurum Sağlık Kurulu değerlendirmesinde çalışma gücü kaybı oranının %38 olarak belirlendiği, 5510 sayılı Kanun madde 28 kapsamında aranan en az %40 çalışma gücü kaybı şartının sağlanmadığı anlaşıldığından tahsis talebinin reddine karar verilmiştir.",
    nextStep: "Sağlık kurulu kararına itiraz için yeni tıbbi belgelerle birlikte ilgili mevzuatta öngörülen itiraz yollarının değerlendirilmesi gerekir.",
  }),
  medicalReport({
    id: "test-engelli-raporu-olumlu-yuzde-52",
    fileName: "test-engelli-raporu-olumlu-yuzde-52.pdf",
    title: "T.C. SAĞLIK BAKANLIĞI ERİŞKİNLER İÇİN ENGELLİLİK SAĞLIK KURULU RAPORU",
    serviceType: "Engelli emeklilik analizi",
    summary: "Test belgesi: Erişkin engelli sağlık kurulu raporu. Rapor oranı %52, sürekli. Engelli emekliliği için olumlu rapor senaryosu.",
    date: "10.03.2026",
    reportNo: "ERAPOR-TEST-52",
    ratio: "%52",
    duration: "Sürekli",
    diagnoses: "KOAH Evre II, kronik solunum yetmezliği, efor kapasitesi sınırlılığı",
    decision: "Erişkin engellilik oranı %52 olarak oy birliğiyle belirlenmiştir.",
  }),
  medicalReport({
    id: "test-engelli-raporu-olumlu-yuzde-64",
    fileName: "test-engelli-raporu-olumlu-yuzde-64.pdf",
    title: "T.C. SAĞLIK BAKANLIĞI ERİŞKİNLER İÇİN ENGELLİLİK SAĞLIK KURULU RAPORU",
    serviceType: "Maluliyet değerlendirmesi",
    summary: "Test belgesi: Erişkin engelli sağlık kurulu raporu. Rapor oranı %64, sürekli. Yüksek oranlı olumlu rapor senaryosu.",
    date: "22.02.2026",
    reportNo: "ERAPOR-TEST-64",
    ratio: "%64",
    duration: "Sürekli",
    diagnoses: "Tip 2 diyabet komplikasyonları, hipertansiyon, periferik nöropati",
    decision: "Erişkin engellilik oranı %64 olarak oy çokluğuyla belirlenmiştir.",
  }),
  medicalReport({
    id: "test-engelli-raporu-sinir-alti-yuzde-38",
    fileName: "test-engelli-raporu-sinir-alti-yuzde-38.pdf",
    title: "T.C. SAĞLIK BAKANLIĞI ERİŞKİNLER İÇİN ENGELLİLİK SAĞLIK KURULU RAPORU",
    serviceType: "Engelli emeklilik analizi",
    summary: "Test belgesi: Erişkin engelli sağlık kurulu raporu. Rapor oranı %38. Engelli emekliliği sınırının altında kalan rapor senaryosu.",
    date: "04.04.2026",
    reportNo: "ERAPOR-TEST-38",
    ratio: "%38",
    duration: "Süreli - 2 yıl",
    diagnoses: "Bel fıtığı operasyon öyküsü, hafif derecede hareket kısıtlılığı",
    decision: "Erişkin engellilik oranı %38 olarak belirlenmiş, kontrol muayenesi önerilmiştir.",
  }),
  medicalReport({
    id: "test-engelli-raporu-sureli-kontrol",
    fileName: "test-engelli-raporu-sureli-kontrol.pdf",
    title: "T.C. SAĞLIK BAKANLIĞI ERİŞKİNLER İÇİN ENGELLİLİK SAĞLIK KURULU RAPORU",
    serviceType: "Engelli emeklilik analizi",
    summary: "Test belgesi: Erişkin engelli sağlık kurulu raporu. Rapor oranı %45, süreli ve kontrol gerektiren sınır senaryosu.",
    date: "14.01.2026",
    reportNo: "ERAPOR-TEST-45",
    ratio: "%45",
    duration: "Süreli - 1 yıl",
    diagnoses: "Romatoid artrit, dönemsel alevlenme, eklem hareket açıklığında kısıtlılık",
    decision: "Erişkin engellilik oranı %45 olarak belirlenmiş, kontrol muayenesi şartı konulmuştur.",
  }),
];

const legacyFixtures = [
  legacyFixture(fixtures[0], "sahte-hizmet-dokumu-uygun.pdf"),
  legacyFixture(fixtures[1], "sahte-hizmet-dokumu-eksik-prim.pdf"),
  legacyFixture(fixtures[6], "sahte-saglik-raporu-yuzde-52.pdf"),
  legacyFixture(fixtures[8], "sahte-saglik-raporu-belirsiz.pdf"),
  legacyFixture(fixtures[4], "sahte-sgk-ret-karari.pdf"),
  petitionDocument({
    id: "sahte-dilekce-ornegi",
    fileName: "sahte-dilekce-ornegi.pdf",
    title: "T.C. SOSYAL GÜVENLİK KURUMU İL MÜDÜRLÜĞÜNE İTİRAZ DİLEKÇESİ",
    serviceType: "SGK red itiraz ön analizi",
    summary: "Test belgesi: SGK ret kararına itiraz dilekçesi. Konu engelli emeklilik başvurusunun yeniden değerlendirilmesi talebi.",
    subject: "Engelli emeklilik tahsis talebinin reddine itiraz ve yeniden değerlendirme talebi",
    bodyText: "Kurumunuzca tesis edilmiş olan emeklilik tahsis talebi ret kararının, ekte sunduğum güncel yetkilendirilmiş hakem hastane raporu (%52 sürekli) ve hizmet dökümündeki 3900 prim günü dikkate alınarak 5510 sayılı Kanun madde 28 uyarınca yeniden değerlendirilmesini arz ve talep ederim.",
  }),
];

async function generateAll() {
  for (const fixture of [...fixtures, ...legacyFixtures]) {
    await createFixturePdf(fixture);
  }

  writeFileSync(
    join(outputDir, "manifest.json"),
    JSON.stringify(
      fixtures.map(({ id, fileName, title, type, serviceType, documentSummary }) => ({
        id,
        fileName,
        title,
        type,
        serviceType,
        documentSummary,
      })),
      null,
      2,
    ),
    "utf8",
  );

  console.log(`Generated ${fixtures.length} UTF-8 compatible fixture PDFs in ${outputDir}`);
}

function legacyFixture(source, fileName) {
  return {
    ...source,
    id: fileName.replace(/\.pdf$/i, ""),
    fileName,
  };
}

function serviceDocument(config) {
  return {
    ...config,
    type: "Hizmet Dökümü",
    documentSummary: config.summary,
    kind: "service",
  };
}

function rejectionDocument(config) {
  return {
    ...config,
    type: "Ret Kararı",
    documentSummary: config.summary,
    kind: "rejection",
  };
}

function medicalReport(config) {
  return {
    ...config,
    type: "Engelli Sağlık Kurulu Raporu",
    documentSummary: config.summary,
    kind: "medical",
  };
}

function petitionDocument(config) {
  return {
    ...config,
    type: "Dilekçe",
    documentSummary: config.summary,
    kind: "petition",
  };
}

function row(year, days, office, job) {
  const monthlyBase = 11500 + (Number(year) - 2010) * 1750 + days * 7;
  return {
    year,
    days,
    office,
    job,
    earnings: monthlyBase.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  };
}

function createFixturePdf(fixture) {
  return new Promise((resolvePromise, rejectPromise) => {
    const filePath = join(outputDir, fixture.fileName);
    const doc = new PDFDocument({ margin: 38, size: "A4", info: { Title: fixture.title } });
    const stream = createWriteStream(filePath);

    stream.on("finish", resolvePromise);
    stream.on("error", rejectPromise);
    doc.on("error", rejectPromise);
    doc.pipe(stream);

    if (regularFontPath) {
      doc.registerFont("Regular", regularFontPath);
      doc.font("Regular");
    }

    renderVerificationHeader(doc, fixture);
    renderTitle(doc, fixture.title);
    renderPersonBlock(doc);

    if (fixture.kind === "service") {
      renderServiceDocument(doc, fixture);
    } else if (fixture.kind === "rejection") {
      renderRejectionDocument(doc, fixture);
    } else if (fixture.kind === "petition") {
      renderPetitionDocument(doc, fixture);
    } else {
      renderMedicalReport(doc, fixture);
    }

    renderTestFooter(doc);
    doc.end();
  });
}

function renderVerificationHeader(doc, fixture) {
  doc.rect(38, 38, 519, 32).fill("#f3f4f6");
  doc.fillColor("#374151").fontSize(8)
    .text("e-Devlet Kapısı Barkodlu Belge Doğrulama", 48, 45, { width: 300 })
    .text(`Belge Takip No: ${fixture.id.toUpperCase()}-${fixture.fileName.slice(0, 4).toUpperCase()}`, 48, 57, { width: 390 });
  doc.rect(454, 42, 94, 24).stroke("#9ca3af");
  doc.fillColor("#6b7280").fontSize(7).text("BARKOD / KAREKOD", 462, 51);
  doc.moveDown(3);
}

function renderTitle(doc, title) {
  doc.fillColor("#1e3a8a").fontSize(13.5).text(title, 38, 92, { align: "center", width: 519 });
  doc.moveDown(1.2);
}

function renderPersonBlock(doc) {
  const startY = 130;
  doc.roundedRect(38, startY, 519, 78, 4).stroke("#d1d5db");
  doc.fillColor("#111827").fontSize(9.5)
    .text(`T.C. Kimlik No : ${person.id}`, 50, startY + 10)
    .text(`Adı Soyadı     : ${person.name}`, 50, startY + 26)
    .text(`Doğum Tarihi   : ${person.birthDate}`, 50, startY + 42)
    .text(`Baba / Ana Adı : ${person.fatherName} / ${person.motherName}`, 50, startY + 58);
  doc.y = startY + 96;
}

function renderServiceDocument(doc, fixture) {
  renderSectionTitle(doc, "TESCİL BİLGİLERİ");
  const boxY = doc.y;
  doc.roundedRect(38, boxY, 519, 70, 4).stroke("#d1d5db");
  doc.fillColor("#1f2937").fontSize(9.5)
    .text(`Sigorta Kapsamı      : ${fixture.insuranceType}`, 50, boxY + 10)
    .text(`Sigortalılık Durumu  : ${fixture.status}`, 50, boxY + 26)
    .text(`İlk Tescil Tarihi    : ${fixture.registrationDate}`, 50, boxY + 42)
    .text(`Toplam Prim Günü     : ${fixture.totalDays} Gün`, 50, boxY + 58);
  doc.y = boxY + 90;

  renderSectionTitle(doc, "DÖNEMSEL PRİM VE HİZMET BİLGİLERİ");
  renderServiceTable(doc, fixture.rows, fixture.insuranceType.startsWith("4B") ? "4B" : "4A");
  doc.moveDown(1);
  doc.fillColor("#374151").fontSize(8.5)
    .text("Açıklama: Bu tablo, e-Devlet üzerinden alınan barkodlu hizmet dökümü düzenine benzeyen sentetik test verisidir.", { width: 519 });
}

function renderServiceTable(doc, rows, scope) {
  const columns = [
    { label: "Yıl", x: 48, width: 44 },
    { label: "Kapsam", x: 96, width: 56 },
    { label: "İşyeri / Müdürlük", x: 156, width: 130 },
    { label: "Meslek", x: 290, width: 110 },
    { label: "Gün", x: 404, width: 42 },
    { label: "Kazanç", x: 450, width: 88 },
  ];
  let y = doc.y;

  doc.rect(38, y, 519, 20).fill("#e5e7eb");
  doc.fillColor("#111827").fontSize(8.5);
  for (const column of columns) {
    doc.text(column.label, column.x, y + 6, { width: column.width });
  }
  y += 20;

  for (const item of rows) {
    if (y > 755) {
      doc.addPage();
      if (regularFontPath) doc.font("Regular");
      y = 50;
    }

    doc.rect(38, y, 519, 18).stroke("#e5e7eb");
    doc.fillColor("#374151").fontSize(8)
      .text(item.year, 48, y + 5, { width: 44 })
      .text(scope, 96, y + 5, { width: 56 })
      .text(item.office, 156, y + 5, { width: 130 })
      .text(item.job, 290, y + 5, { width: 110 })
      .text(String(item.days), 404, y + 5, { width: 42 })
      .text(`${item.earnings} TL`, 450, y + 5, { width: 88 });
    y += 18;
  }

  doc.y = y + 12;
}

function renderRejectionDocument(doc, fixture) {
  renderSectionTitle(doc, "TAHSİS TALEBİ DEĞERLENDİRME KARARI");
  doc.fillColor("#1f2937").fontSize(9.5)
    .text(`Karar No      : ${fixture.decisionNo}`)
    .text(`Karar Tarihi  : ${fixture.decisionDate}`)
    .text("Başvuru Türü  : Engelli yaşlılık aylığı tahsis talebi")
    .moveDown(0.8);

  renderTextBox(doc, "Ret Gerekçesi", fixture.reason);
  renderTextBox(doc, "Başvuru / İtiraz Notu", fixture.nextStep);
  renderTextBox(doc, "Dayanak", "5510 sayılı Sosyal Sigortalar ve Genel Sağlık Sigortası Kanunu madde 28 ve Kurum Sağlık Kurulu değerlendirme hükümleri.");
}

function renderPetitionDocument(doc, fixture) {
  renderSectionTitle(doc, "DİLEKÇE METNİ");
  doc.fillColor("#1f2937").fontSize(9.5)
    .text(`Konu: ${fixture.subject}`, { width: 519 })
    .moveDown(0.8);

  renderTextBox(doc, "Açıklamalar", fixture.bodyText);
  doc.fillColor("#374151").fontSize(9.5)
    .text("Gereğini bilgilerinize saygılarımla arz ederim.", 38, doc.y + 8, {
      width: 519,
      align: "right",
    });
}

function renderMedicalReport(doc, fixture) {
  renderSectionTitle(doc, "ERİŞKİN ENGELLİ SAĞLIK KURULU RAPOR BİLGİLERİ");
  const boxY = doc.y;
  doc.roundedRect(38, boxY, 519, 98, 4).stroke("#d1d5db");
  doc.fillColor("#1f2937").fontSize(9.5)
    .text(`Rapor No       : ${fixture.reportNo}`, 50, boxY + 10)
    .text(`Rapor Tarihi   : ${fixture.date}`, 50, boxY + 26)
    .text(`Engel Oranı    : ${fixture.ratio}`, 50, boxY + 42)
    .text(`Geçerlilik     : ${fixture.duration}`, 50, boxY + 58)
    .text(`Rapor Kullanımı: Sosyal güvenlik işlemleri için ön değerlendirme`, 50, boxY + 74);
  doc.y = boxY + 118;

  renderTextBox(doc, "Tanı / Klinik Bulgular", fixture.diagnoses);
  renderTextBox(doc, "Kurul Kararı", fixture.decision);
  renderTextBox(doc, "Not", "Bu belge, eğitim ve test amacıyla hazırlanmış sentetik bir rapordur; gerçek tıbbi kurul kararı yerine kullanılamaz.");
}

function renderSectionTitle(doc, title) {
  doc.fillColor("#1e3a8a").fontSize(11).text(title, { underline: true });
  doc.moveDown(0.45);
}

function renderTextBox(doc, title, text) {
  const y = doc.y;
  const height = Math.max(58, doc.heightOfString(text, { width: 491, lineGap: 2 }) + 34);
  doc.roundedRect(38, y, 519, height, 4).stroke("#d1d5db");
  doc.fillColor("#111827").fontSize(9.5).text(title, 50, y + 10);
  doc.fillColor("#374151").fontSize(9).text(text, 50, y + 27, { width: 491, align: "justify", lineGap: 2 });
  doc.y = y + height + 14;
}

function renderTestFooter(doc) {
  const footerText = "BU BELGE TEST VE GELİŞTİRME AMAÇLIDIR. GERÇEK SOSYAL GÜVENLİK VEYA SAĞLIK İŞLEMLERİNDE KULLANILAMAZ.";
  doc.fillColor("#9ca3af").fontSize(7.5).text(footerText, 38, 800, { align: "center", width: 519 });
}

generateAll().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
