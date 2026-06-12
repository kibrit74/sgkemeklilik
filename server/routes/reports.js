import { Router } from "express";
import { existsSync } from "node:fs";
import PDFDocument from "pdfkit";
import {
  createReportRecord,
  createRevisionRequest,
  getReportRecord,
  hasValidReportAccess,
  listReportRecordsForOwner,
  persistReportRecord,
  updateReportText,
} from "../services/reportStore.js";
import { cleanReportMarkdownSources } from "../services/reportFormatting.js";
import { normalizeEmail, readSessionFromRequest } from "../services/userSession.js";
import {
  generatePetitionText,
  writePetitionPdf,
  writePetitionDocx,
} from "../services/petitionService.js";

const router = Router();

router.get("/reports", async (req, res, next) => {
  try {
    const user = readSessionFromRequest(req);
    if (!user) {
      res.status(401).json({ error: "Rapor geçmişi için Google ile giriş yapmalısınız." });
      return;
    }

    const rows = await listReportRecordsForOwner(user.email, { dataApiJwt: user.dataApiJwt });
    res.json({ ok: true, reports: rows.map(toPublicReport) });
  } catch (error) {
    next(error);
  }
});

router.get("/reports/:token.pdf", async (req, res, next) => {
  try {
    const user = readSessionFromRequest(req);
    const reportData = await getReportRecord(req.params.token, { dataApiJwt: user?.dataApiJwt });

    if (!reportData) {
      res.status(404).send("Rapor bulunamadı veya erişim süresi dolmuş.");
      return;
    }

    if (!canReadReport({ reportData, user, accessKey: req.get("X-Report-Access-Key") })) {
      res.status(403).send("Rapor erişim yetkiniz yok.");
      return;
    }

    writeReportPdf(res, reportData.title || "SGK Asistan Raporu", reportData.report);
  } catch (error) {
    next(error);
  }
});

router.get("/reports/:token", async (req, res, next) => {
  try {
    const user = readSessionFromRequest(req);
    const reportData = await getReportRecord(req.params.token, { dataApiJwt: user?.dataApiJwt });
    if (!reportData) {
      res.status(404).json({ error: "Rapor bulunamadı veya erişim süresi dolmuş." });
      return;
    }

    if (!canReadReport({ reportData, user, accessKey: req.get("X-Report-Access-Key") })) {
      res.status(403).json({ error: "Rapor erişim yetkiniz yok." });
      return;
    }

    res.json({ ok: true, report: toPublicReport(reportData) });
  } catch (error) {
    next(error);
  }
});

router.post("/reports", async (req, res, next) => {
  try {
    const user = readSessionFromRequest(req);
    const title = String(req.body.title || "Vesta Ön Değerlendirme Raporu").slice(0, 160);
    const content = String(req.body.content || "").trim();
    const ownerEmail = normalizeEmail(user?.email || req.body.ownerEmail || req.body.ownerId);
    const ownerId = String(user?.id || req.body.ownerId || ownerEmail || "");

    if (!content) {
      res.status(400).json({ error: "Rapor içeriği boş olamaz." });
      return;
    }

    if (!ownerEmail) {
      res.status(401).json({ error: "Raporu kaydetmek için giriş yapmalısınız." });
      return;
    }

    const report = content.slice(0, 200000);
    const record = createReportRecord({
      title,
      report,
      ownerId,
      ownerEmail,
      serviceType: req.body.serviceType || title,
      summary: req.body.summary || "",
    });

    await persistReportRecord({
      ...record,
      title,
      report,
      ownerId,
      ownerEmail,
      serviceType: req.body.serviceType || title,
      summary: req.body.summary || "",
      dataApiJwt: user?.dataApiJwt,
    });

    res.status(201).json({ ok: true, ...record });
  } catch (error) {
    next(error);
  }
});

router.post("/reports/:token/revisions", async (req, res, next) => {
  try {
    const user = readSessionFromRequest(req);
    if (!user) {
      res.status(401).json({ error: "Revizyon talebi için Google ile giriş yapmalısınız." });
      return;
    }

    const reportData = await getReportRecord(req.params.token, { dataApiJwt: user.dataApiJwt });
    if (!reportData) {
      res.status(404).json({ error: "Rapor bulunamadı." });
      return;
    }

    if (normalizeEmail(reportData.ownerEmail || reportData.ownerId) !== normalizeEmail(user.email)) {
      res.status(403).json({ error: "Bu rapor için revizyon talebi oluşturamazsınız." });
      return;
    }

    const message = String(req.body.message || "").trim();
    if (message.length < 10) {
      res.status(400).json({ error: "Revizyon talebi en az 10 karakter olmalıdır." });
      return;
    }

    const request = await createRevisionRequest({
      reportToken: reportData.token,
      ownerEmail: user.email,
      message,
      dataApiJwt: user.dataApiJwt,
    });
    res.status(201).json({ ok: true, request });
  } catch (error) {
    next(error);
  }
});

router.post("/reports/:token/petition", async (req, res, next) => {
  try {
    const user = readSessionFromRequest(req);
    const reportData = await getReportRecord(req.params.token, { dataApiJwt: user?.dataApiJwt });

    if (!reportData) {
      res.status(404).json({ error: "Rapor bulunamadı veya erişim süresi dolmuş." });
      return;
    }

    if (!canReadReport({ reportData, user, accessKey: req.get("X-Report-Access-Key") })) {
      res.status(403).json({ error: "Rapor erişim yetkiniz yok." });
      return;
    }

    const { petitionType, answers } = req.body;
    if (!petitionType || !answers) {
      res.status(400).json({ error: "Dilekçe türü ve form yanıtları gereklidir." });
      return;
    }

    const petitionText = await generatePetitionText({
      report: toPublicReport(reportData),
      petitionType,
      answers,
    });

    // Appending petition content to report text and updating database/store
    const updatedReportText = `${reportData.report}\n\n## Dilekçe Taslağı\n\n${petitionText}`;
    await updateReportText(reportData.token, updatedReportText, user?.dataApiJwt);

    res.json({ ok: true, petitionText });
  } catch (error) {
    next(error);
  }
});

router.put("/reports/:token/petition", async (req, res, next) => {
  try {
    const user = readSessionFromRequest(req);
    const reportData = await getReportRecord(req.params.token, { dataApiJwt: user?.dataApiJwt });

    if (!reportData) {
      res.status(404).json({ error: "Rapor bulunamadı veya erişim süresi dolmuş." });
      return;
    }

    if (!canReadReport({ reportData, user, accessKey: req.get("X-Report-Access-Key") })) {
      res.status(403).json({ error: "Rapor erişim yetkiniz yok." });
      return;
    }

    const { petitionText } = req.body;
    if (petitionText === undefined) {
      res.status(400).json({ error: "Dilekçe içeriği gereklidir." });
      return;
    }

    const parts = reportData.report.split("## Dilekçe Taslağı");
    const baseReport = parts[0].trim();
    const updatedReportText = `${baseReport}\n\n## Dilekçe Taslağı\n\n${petitionText.trim()}`;

    await updateReportText(reportData.token, updatedReportText, user?.dataApiJwt);

    res.json({ ok: true, petitionText });
  } catch (error) {
    next(error);
  }
});

router.post("/reports/petition/download", async (req, res, next) => {
  try {
    const { petitionText, format } = req.body;
    if (!petitionText) {
      res.status(400).json({ error: "Dilekçe içeriği boş olamaz." });
      return;
    }

    if (format === "docx") {
      await writePetitionDocx(res, petitionText);
    } else {
      // Default is PDF
      writePetitionPdf(res, petitionText);
    }
  } catch (error) {
    next(error);
  }
});

function canReadReport({ reportData, user, accessKey }) {
  if (user && normalizeEmail(reportData.ownerEmail || reportData.ownerId) === normalizeEmail(user.email)) {
    return true;
  }
  return hasValidReportAccess(reportData, accessKey);
}

function toPublicReport(report) {
  return {
    token: report.token,
    accessKey: report.accessKey,
    serviceType: report.serviceType || report.title,
    title: report.title,
    date: report.createdAt,
    createdAt: report.createdAt,
    report: report.report,
    summary: report.summary,
    status: report.status || "ready",
  };
}

export function writeReportPdf(res, title, report) {
  const pdf = new PDFDocument({
    margin: 48,
    size: "A4",
    info: {
      Title: title,
      Author: "Vesta SGK Asistan",
      Subject: "SGK ön değerlendirme raporu",
    },
  });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", 'attachment; filename="vesta-sgk-raporu.pdf"; filename*=UTF-8\'\'vesta-sgk-raporu.pdf');
  pdf.pipe(res);
  registerPdfFonts(pdf);
  renderReportPdf(pdf, title, cleanReportMarkdownSources(report));
  pdf.end();
}

function registerPdfFonts(pdf) {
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
}

function renderReportPdf(pdf, title, report) {
  const pageWidth = pdf.page.width - pdf.page.margins.left - pdf.page.margins.right;
  const lines = String(report || "Rapor içeriği oluşturulamadı.").split(/\r?\n/);

  pdf.fillColor("#0f172a").font(pdfFont(pdf, "ReportBold")).fontSize(19)
    .text(title, { width: pageWidth });
  pdf.moveDown(0.35);
  pdf.fillColor("#64748b").font(pdfFont(pdf)).fontSize(9.5)
    .text(`Oluşturma tarihi: ${new Date().toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" })}`);
  pdf.moveDown(0.9);

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      pdf.moveDown(0.35);
      continue;
    }

    ensurePdfSpace(pdf, 52);

    if (line === "---") {
      pdf.moveDown(0.35);
      pdf.strokeColor("#d7dee8").lineWidth(0.8)
        .moveTo(pdf.page.margins.left, pdf.y)
        .lineTo(pdf.page.width - pdf.page.margins.right, pdf.y)
        .stroke();
      pdf.moveDown(0.7);
      continue;
    }

    if (line.startsWith("# ")) {
      pdf.fillColor("#0f172a").font(pdfFont(pdf, "ReportBold")).fontSize(17)
        .text(line.replace(/^#\s+/, ""), { width: pageWidth });
      pdf.moveDown(0.5);
      continue;
    }

    if (line.startsWith("## ")) {
      pdf.moveDown(0.55);
      pdf.fillColor("#b7791f").font(pdfFont(pdf, "ReportBold")).fontSize(13.5)
        .text(line.replace(/^##\s+/, ""), { width: pageWidth });
      pdf.moveDown(0.35);
      continue;
    }

    if (line.startsWith("- ")) {
      pdf.fillColor("#1f2937").font(pdfFont(pdf)).fontSize(10.6)
        .text(`• ${line.replace(/^-\s+/, "")}`, {
          width: pageWidth - 14,
          indent: 14,
          lineGap: 3,
        });
      pdf.moveDown(0.25);
      continue;
    }

    pdf.fillColor("#1f2937").font(pdfFont(pdf)).fontSize(10.8)
      .text(line, { width: pageWidth, lineGap: 3 });
    pdf.moveDown(0.3);
  }
}

function ensurePdfSpace(pdf, height) {
  if (pdf.y + height > pdf.page.height - pdf.page.margins.bottom) {
    pdf.addPage();
  }
}

function hasFont(pdf, name) {
  return Boolean(pdf._registeredFonts?.[name]);
}

function pdfFont(pdf, preferred = "ReportRegular") {
  if (hasFont(pdf, preferred)) return preferred;
  if (hasFont(pdf, "ReportRegular")) return "ReportRegular";
  return "Helvetica";
}

export default router;
