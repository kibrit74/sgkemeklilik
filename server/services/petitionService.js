import { existsSync } from "node:fs";
import PDFDocument from "pdfkit";
import { Document, Packer, Paragraph, TextRun, AlignmentType } from "docx";
import { createConfiguredModelClient } from "./llmAnalysis.js";
import { buildMevzuatContext } from "./mevzuatContext.js";

// Helper to construct model prompt for petition generation
export function buildPetitionPrompt({ reportTitle, reportText, petitionType, answers, mevzuatText }) {
  const petitionTypeLabels = {
    saglik_kurulu_yeniden_basvuru: "Yeniden Engelli Sağlık Kurulu Raporu Sevk/Başvuru Dilekçesi",
    askerlik_borclanmasi: "Askerlik Borçlanması Başvuru Dilekçesi",
    dogum_borclanmasi: "Doğum Borçlanması Başvuru Dilekçesi",
    genel_itiraz: "SGK Kararına İtiraz/Yeniden İnceleme Dilekçesi",
  };

  const petitionTypeLabel = petitionTypeLabels[petitionType] || "SGK Başvuru/İtiraz Dilekçesi";

  return `Sen Türk sosyal güvenlik mevzuatı konusunda uzman bir SGK ön değerlendirme asistanısın.
Kullanıcının daha önce yapılan analiz raporu ve verdiği spesifik bilgilere dayanarak, resmi kuruma sunulmak üzere profesyonel ve resmi bir dilekçe metni hazırlayacaksın.

Dilekçe Türü: ${petitionTypeLabel} (${petitionType})
Kullanıcı Tarafından Sağlanan Bilgiler:
${JSON.stringify(answers, null, 2)}

Mevcut Analiz Raporu:
${reportText}

Mevzuat ve Resmi Yazışma Kuralları:
1. Başlık: "T.C. SOSYAL GÜVENLİK KURUMU BAŞKANLIĞI ... İL MÜDÜRLÜĞÜNE / ... SOSYAL GÜVENLİK MERKEZİNE" şeklinde olmalıdır. Kullanıcının ikametgah veya adresindeki il/ilçeye göre boşlukları mantıklı doldur, belirsizse "[...]" şeklinde bırak.
2. Dilekçe Sahibi Bilgileri: T.C. Kimlik No, Adı Soyadı, Adres, Telefon Numarası en üstte veya başlığın hemen altında temiz ve okunaklı bir blok halinde yer almalıdır. Eksik alanlar için "[...]" yer tutucusunu kullan.
3. Konu: Başvurunun/itirazın amacını açıklayan net bir Konu başlığı olmalıdır (örn: "Konu: Askerlik Borçlanması Talebi Hk." veya "Konu: Kurum Sağlık Kurulu Kararına İtiraz").
4. Açıklamalar: Olayın ve talebin hukuki ve fiili gerekçelerini maddeler halinde, kronolojik ve anlaşılır şekilde yaz. İlgili kanun maddelerine (örn. 5510 Sayılı Kanun Madde 28, Madde 41 vb.) ve varsa analiz raporundaki kritik tespitlere atıfta bulun.
5. Talep ve Sonuç: Net bir talep cümlesi olmalı ve "Gereğinin yapılmasını arz ederim." ifadesiyle bitmelidir.
6. Tarih ve İmza: Dilekçenin yazıldığı tarih (örneğin bugünün tarihi) ve imza alanı sağ altta hizalı olacak şekilde tasarlanmalıdır.
7. Ekler (EKLER): Sunulması gereken ek belgeleri (T.C. Kimlik fotokopisi, hizmet dökümü, sağlık kurulu raporu, ret kararı vb.) sol alt köşede "EKLER:" başlığı altında listele.
8. ÖNEMLİ KISIT: Asla sahte barkod, QR kod, e-Devlet doğrulama kodu, resmi logo veya resmi belge görünümü üretme. Sadece saf metin / markdown formatında temiz bir içerik üret.

Mevzuat Bağlamı:
${mevzuatText}

Lütfen yukarıdaki kurallara ve verilere göre sadece resmi dilekçe metnini üret.`;
}

// Generate petition text using LLM
export async function generatePetitionText({ report, petitionType, answers }) {
  const modelClient = createConfiguredModelClient();
  if (!modelClient) {
    throw new Error("LLM modeli yapılandırılamadı.");
  }

  const profile = {
    serviceType: report.serviceType,
    question: `Dilekçe tipi: ${petitionType}`,
    documentSummary: report.report,
  };

  const mevzuatContext = buildMevzuatContext(profile);
  const prompt = buildPetitionPrompt({
    reportTitle: report.title,
    reportText: report.report,
    petitionType,
    answers,
    mevzuatText: mevzuatContext.text,
  });

  const response = await modelClient.generate(prompt);
  // Clean markdown code blocks if the model wrapped it in ```markdown ... ```
  let cleaned = response.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```[a-zA-Z]*\n/, "").replace(/\n```$/, "");
  }
  return cleaned.trim();
}

// Write generated petition text to a PDF response
export function writePetitionPdf(res, petitionText) {
  const pdf = new PDFDocument({
    margin: 54, // Standard official margin (~2cm)
    size: "A4",
    info: {
      Title: "SGK Başvuru Dilekçesi",
      Author: "Vesta SGK Asistan",
    },
  });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", 'attachment; filename="sgk-basvuru-dilekcesi.pdf"; filename*=UTF-8\'\'sgk-basvuru-dilekcesi.pdf');
  pdf.pipe(res);

  // Register fonts to support Turkish characters
  const regularFont = [
    "C:/Windows/Fonts/arial.ttf",
    "C:/Windows/Fonts/calibri.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
  ].find((fontPath) => existsSync(fontPath));

  const boldFont = [
    "C:/Windows/Fonts/arialbd.ttf",
    "C:/Windows/Fonts/calibrib.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
  ].find((fontPath) => existsSync(fontPath));

  if (regularFont) {
    pdf.registerFont("ReportRegular", regularFont);
    pdf.font("ReportRegular");
  }
  if (boldFont) {
    pdf.registerFont("ReportBold", boldFont);
  }

  const getFont = (preferred) => {
    if (preferred === "bold" && boldFont) return "ReportBold";
    if (regularFont) return "ReportRegular";
    return "Helvetica";
  };

  const pageWidth = pdf.page.width - pdf.page.margins.left - pdf.page.margins.right;
  const lines = petitionText.split(/\r?\n/);

  let isEkSection = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      pdf.moveDown(0.5);
      continue;
    }

    // Check height to avoid orphan lines
    if (pdf.y + 40 > pdf.page.height - pdf.page.margins.bottom) {
      pdf.addPage();
    }

    // Title styling
    if (line.includes("MÜDÜRLÜĞÜNE") || line.includes("MERKEZİNE") || line.toUpperCase().startsWith("T.C. SOSYAL GÜVENLİK")) {
      pdf.fillColor("#000000").font(getFont("bold")).fontSize(12)
        .text(line, { align: "center", width: pageWidth, lineGap: 3 });
      pdf.moveDown(0.3);
      continue;
    }

    // Subject/Konu styling
    if (line.toLowerCase().startsWith("konu:") || line.toLowerCase().startsWith("**konu:**")) {
      const cleanLine = line.replace(/^\*\*|\*\*$/g, "");
      pdf.fillColor("#000000").font(getFont("bold")).fontSize(11)
        .text(cleanLine, { align: "left", width: pageWidth });
      pdf.moveDown(0.5);
      continue;
    }

    // Applicant Info block styling
    if (line.startsWith("T.C. Kimlik No") || line.startsWith("Adı Soyadı") || line.startsWith("Adres") || line.startsWith("Telefon") || line.startsWith("T.C. No")) {
      pdf.fillColor("#000000").font(getFont("regular")).fontSize(11)
        .text(line, { align: "left", width: pageWidth, lineGap: 2 });
      continue;
    }

    // Signature Block detection (Date & Signature typically at the right side)
    // Often formatted like "Tarih: ..." or "İmza" or similar on a line
    if (line.startsWith("Tarih:") || /^\d{2}\.\d{2}\.\d{4}$/.test(line) || line.toLowerCase() === "imza" || line.toLowerCase().startsWith("adı soyadı / imza")) {
      pdf.fillColor("#000000").font(getFont("bold")).fontSize(11)
        .text(line, { align: "right", width: pageWidth });
      continue;
    }

    // Ekler section
    if (line.toLowerCase().startsWith("ekler:") || line.toLowerCase().startsWith("ek:")) {
      isEkSection = true;
      pdf.moveDown(0.8);
      pdf.fillColor("#000000").font(getFont("bold")).fontSize(11)
        .text(line, { align: "left", width: pageWidth });
      continue;
    }

    // If we are in the attachment bullet list
    if (isEkSection && (line.startsWith("-") || line.startsWith("*") || /^\d+\./.test(line))) {
      pdf.fillColor("#000000").font(getFont("regular")).fontSize(10)
        .text(line, { align: "left", width: pageWidth, indent: 15, lineGap: 2 });
      continue;
    }

    // Regular paragraphs
    pdf.fillColor("#000000").font(getFont("regular")).fontSize(11)
      .text(line, { align: "justify", width: pageWidth, lineGap: 4, paragraphGap: 6 });
  }

  pdf.end();
}

// Write generated petition text to a DOCX response
export async function writePetitionDocx(res, petitionText) {
  const lines = petitionText.split(/\r?\n/);
  const children = [];

  let isEkSection = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      children.push(new Paragraph({ spacing: { after: 120 } }));
      continue;
    }

    // Header styling
    if (line.includes("MÜDÜRLÜĞÜNE") || line.includes("MERKEZİNE") || line.toUpperCase().startsWith("T.C. SOSYAL GÜVENLİK")) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 180 },
          children: [
            new TextRun({
              text: line,
              bold: true,
              size: 24, // 12pt
              font: "Arial",
            }),
          ],
        })
      );
      continue;
    }

    // Subject styling
    if (line.toLowerCase().startsWith("konu:") || line.toLowerCase().startsWith("**konu:**")) {
      const cleanLine = line.replace(/^\*\*|\*\*$/g, "");
      children.push(
        new Paragraph({
          alignment: AlignmentType.LEFT,
          spacing: { after: 180 },
          children: [
            new TextRun({
              text: cleanLine,
              bold: true,
              size: 22, // 11pt
              font: "Arial",
            }),
          ],
        })
      );
      continue;
    }

    // Applicant info block
    if (line.startsWith("T.C. Kimlik No") || line.startsWith("Adı Soyadı") || line.startsWith("Adres") || line.startsWith("Telefon") || line.startsWith("T.C. No")) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.LEFT,
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: line,
              size: 22,
              font: "Arial",
            }),
          ],
        })
      );
      continue;
    }

    // Signature Block (align right)
    if (line.startsWith("Tarih:") || /^\d{2}\.\d{2}\.\d{4}$/.test(line) || line.toLowerCase() === "imza" || line.toLowerCase().startsWith("adı soyadı / imza") || (line.includes("/") && line.length < 50 && /imza/i.test(line))) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: line,
              bold: true,
              size: 22,
              font: "Arial",
            }),
          ],
        })
      );
      continue;
    }

    // Ekler section
    if (line.toLowerCase().startsWith("ekler:") || line.toLowerCase().startsWith("ek:")) {
      isEkSection = true;
      children.push(
        new Paragraph({
          alignment: AlignmentType.LEFT,
          spacing: { before: 180, after: 60 },
          children: [
            new TextRun({
              text: line,
              bold: true,
              size: 22,
              font: "Arial",
            }),
          ],
        })
      );
      continue;
    }

    // If we are in the attachment bullet list
    if (isEkSection && (line.startsWith("-") || line.startsWith("*") || /^\d+\./.test(line))) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.LEFT,
          indent: { left: 720 }, // Indent bullet points
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: line,
              size: 20, // 10pt
              font: "Arial",
            }),
          ],
        })
      );
      continue;
    }

    // Regular paragraphs
    children.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFY,
        spacing: { after: 120 },
        lineSpacing: { before: 0, after: 0, line: 276, lineRule: "auto" }, // 1.15 line spacing
        children: [
          new TextRun({
            text: line,
            size: 22,
            font: "Arial",
          }),
        ],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  res.setHeader("Content-Disposition", 'attachment; filename="sgk-basvuru-dilekcesi.docx"; filename*=UTF-8\'\'sgk-basvuru-dilekcesi.docx');
  res.send(buffer);
}
