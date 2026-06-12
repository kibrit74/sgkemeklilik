import { existsSync, readFileSync } from "node:fs";
import { join, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("../../", import.meta.url));
const mevzuatRoot = join(rootDir, "mevzuat");

export const mevzuatDosyalari = {
  engelli_emeklilik: [
    "kanunlar/5510_md28_emeklilik.md",
    "kanunlar/7538_engelli_reform.md",
    "kanunlar/eski_kanunlar_gecis.md",
    "yonetmelikler/maluliyet_yonetmelik_ek1.md",
    "yonetmelikler/sosyal_sigorta_islemleri_yonetmeligi.md",
    "genelgeler/sgk_2025_4.md",
    "kararlar/yargitay_10hd_engelli_emeklilik.md",
  ],
  normal_emeklilik: [
    "kanunlar/5510_md28_emeklilik.md",
    "kanunlar/eski_kanunlar_gecis.md",
    "kanunlar/506_gecici81_tablo.md",
    "kanunlar/7438_eyt.md",
    "yonetmelikler/sosyal_sigorta_islemleri_yonetmeligi.md",
    "genelgeler/sgk_2011_58.md",
    "kararlar/yargitay_10hd_normal_emeklilik.md",
  ],
  maluliyet: [
    "kanunlar/5510_md25_26_27_maluliyet.md",
    "yonetmelikler/maluliyet_yonetmelik_ek1.md",
    "kararlar/yargitay_21hd_maluliyet.md",
  ],
  prim_borc: [
    "kanunlar/5510_md41_borclanma.md",
    "kanunlar/5510_md88_89.md",
    "yonetmelikler/sosyal_sigorta_islemleri_yonetmeligi.md",
    "genelgeler/yapilandirma.md",
  ],
  itiraz_dilekcesi: [
    "usuller/sgk_dilekce_yazisma_sablonlari.md",
    "usuller/sgk_ret_itiraz_sureci.md",
    "yonetmelikler/sosyal_sigorta_islemleri_yonetmeligi.md",
  ],
  issizlik_odenegi: [
    "kanunlar/4447_issizlik_sigortasi.md",
    "yonetmelikler/sosyal_sigorta_islemleri_yonetmeligi.md",
  ],
  genel: [
    "kanunlar/5510_md28_emeklilik.md",
    "kanunlar/eski_kanunlar_gecis.md",
  ],

};

export function getMevzuatFilesForCategory(category) {
  return mevzuatDosyalari[category] ? [...mevzuatDosyalari[category]] : [];
}

export function validateMevzuatFiles() {
  const missing = [];
  const seen = new Set();

  for (const files of Object.values(mevzuatDosyalari)) {
    for (const file of files) {
      if (seen.has(file)) continue;
      seen.add(file);

      const path = resolveMevzuatPath(file);
      if (!existsSync(path) || readFileSync(path, "utf8").trim().length === 0) {
        missing.push(file);
      }
    }
  }

  return missing;
}

export function loadMevzuatContextForCategory(category) {
  const files = getMevzuatFilesForCategory(category);
  if (!files.length) {
    return { category, files: [], sources: [], text: "", isSufficient: false };
  }

  const chunks = [];
  const sources = [];

  for (const file of files) {
    const path = resolveMevzuatPath(file);
    if (!existsSync(path)) continue;

    const content = readFileSync(path, "utf8").trim();
    if (!content) continue;

    chunks.push(`---\nKaynak dosya: ${file}\n\n${content}`);
    sources.push(formatSourceFromMarkdown(file, content));
  }

  return {
    category,
    files,
    sources,
    text: chunks.join("\n\n"),
    isSufficient: chunks.length === files.length && chunks.length > 0,
  };
}

function resolveMevzuatPath(file) {
  const fullPath = normalize(join(mevzuatRoot, file));
  const rel = relative(mevzuatRoot, fullPath);
  if (rel.startsWith("..")) {
    throw new Error(`Mevzuat kökü dışında dosya okunamaz: ${file}`);
  }

  return fullPath;
}

function formatSourceFromMarkdown(file, content) {
  const title = content.match(/^#\s+(.+)$/m)?.[1] || file;
  const reference = content.match(/^\*\*Dipnot:\*\*\s*(.+)$/m)?.[1];
  return reference ? `${title} - ${reference}` : title;
}
