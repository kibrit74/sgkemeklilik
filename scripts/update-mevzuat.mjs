import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const mevzuatRoot = join(root, "mevzuat");

const sources = [
  {
    file: "kanunlar/5510_md28_emeklilik.md",
    title: "5510 md.28 Yaşlılık ve Engelli Emeklilik",
    url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.5510.pdf",
    fallbackNote: "[5510 md.28]",
  },
  {
    file: "kanunlar/5510_md25_26_27_maluliyet.md",
    title: "5510 md.25-26-27 Maluliyet",
    url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.5510.pdf",
    fallbackNote: "[5510 md.25] [5510 md.26] [5510 md.27]",
  },
  {
    file: "kanunlar/506_gecici81_tablo.md",
    title: "506 Geçici 81 Emeklilik Geçiş Tablosu",
    url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.3.506.pdf",
    fallbackNote: "[506 geçici md.81]",
  },
  {
    file: "kanunlar/7438_eyt.md",
    title: "7438 EYT Düzenlemesi",
    url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.7438.pdf",
    fallbackNote: "[7438]",
  },
  {
    file: "kanunlar/7538_engelli_reform.md",
    title: "7538 Engelli Emeklilik Reformu",
    url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.7538.pdf",
    fallbackNote: "[7538]",
  },
  {
    file: "kanunlar/5510_md88_89.md",
    title: "5510 md.88-89 Prim Borcu",
    url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.5510.pdf",
    fallbackNote: "[5510 md.88] [5510 md.89]",
  },
  {
    file: "yonetmelikler/maluliyet_yonetmelik_ek1.md",
    title: "Maluliyet Yönetmeliği Ek-1",
    url: "https://www.mevzuat.gov.tr",
    fallbackNote: "[Maluliyet Yönetmeliği Ek-1]",
  },
  {
    file: "genelgeler/sgk_2025_4.md",
    title: "SGK Genelge 2025/4",
    url: "https://www.sgk.gov.tr",
    fallbackNote: "[SGK 2025/4]",
  },
  {
    file: "genelgeler/sgk_2018_38.md",
    title: "SGK Genelge 2018/38",
    url: "https://www.sgk.gov.tr",
    fallbackNote: "[SGK 2018/38]",
  },
  {
    file: "genelgeler/sgk_2011_58.md",
    title: "SGK Genelge 2011/58",
    url: "https://www.sgk.gov.tr",
    fallbackNote: "[SGK 2011/58]",
  },
  {
    file: "genelgeler/yapilandirma.md",
    title: "SGK Prim Borcu Yapılandırma",
    url: "https://www.sgk.gov.tr",
    fallbackNote: "[SGK yapılandırma]",
  },
  {
    file: "kararlar/yargitay_10hd_engelli_emeklilik.md",
    title: "Yargıtay 10. HD Engelli Emeklilik",
    url: "https://emsal.co",
    fallbackNote: "[Yargıtay 10. HD]",
  },
  {
    file: "kararlar/yargitay_10hd_normal_emeklilik.md",
    title: "Yargıtay 10. HD Normal Emeklilik",
    url: "https://emsal.co",
    fallbackNote: "[Yargıtay 10. HD]",
  },
  {
    file: "kararlar/yargitay_21hd_maluliyet.md",
    title: "Yargıtay 21. HD Maluliyet",
    url: "https://emsal.co",
    fallbackNote: "[Yargıtay 21. HD]",
  },
];

for (const source of sources) {
  const path = join(mevzuatRoot, source.file);
  mkdirSync(dirname(path), { recursive: true });

  if (!process.argv.includes("--force") && existsSync(path)) {
    const existing = readFileSync(path, "utf8");
    if (existing.includes("**Resmi kaynak:**") && !existing.includes("PDF kaynak indirildi")) {
      console.log(`Korundu: ${source.file} (--force ile ezilebilir)`);
      continue;
    }
  }

  const markdown = await fetchAsMarkdown(source);
  writeFileSync(path, markdown, "utf8");
  console.log(`Güncellendi: ${source.file}`);
}

async function fetchAsMarkdown(source) {
  const response = await fetch(source.url);
  if (!response.ok) {
    throw new Error(`${source.url} indirilemedi: ${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "";
  const buffer = Buffer.from(await response.arrayBuffer());
  const body = contentType.includes("pdf")
    ? `PDF kaynak indirildi. Tam metin ayrıştırması için PDF parser eklenmelidir.\n\nKaynak boyutu: ${buffer.length} byte`
    : htmlToText(buffer.toString("utf8"));

  return `# ${source.title}

**Kaynak türü:** Resmi mevzuat
**Resmi kaynak:** ${source.url}
**Son kontrol tarihi:** ${new Date().toISOString().slice(0, 10)}

${body}

**Dipnot:** ${source.fallbackNote}
`;
}

function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&ouml;/g, "ö")
    .replace(/&uuml;/g, "ü")
    .replace(/&ccedil;/g, "ç")
    .replace(/&Ouml;/g, "Ö")
    .replace(/&Uuml;/g, "Ü")
    .replace(/&Ccedil;/g, "Ç")
    .replace(/&amp;/g, "&")
    .replace(/\s+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}
