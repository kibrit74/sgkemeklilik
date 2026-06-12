import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const libraryPath = fileURLToPath(new URL("../../sgk_mevzuat_kutuphanesi.md", import.meta.url));
const detailedLibraryPath = fileURLToPath(new URL("../../mevzuat", import.meta.url));
let cachedLibrary;

const MODULE_RULES = {
  engelliEmeklilik: {
    label: "Engelli emeklilik",
    triggers: ["engelli", "rapor", "çalışma gücü", "emeklilik", "7538"],
    terms: ["5510", "7538", "2025/4", "2018/38", "maluliyet ve çalışma", "md. 28", "madde 28", "geçici madde 6", "geçici madde 10", "506", "yargıtay 10"],
  },
  normalEmeklilik: {
    label: "Normal emeklilik",
    triggers: ["normal emeklilik", "ne zaman emekli", "yaşlılık aylığı", "yaşlılık", "eyt", "kademeli yaş"],
    terms: ["5510", "eyt", "7438", "506", "geçici 81", "geçici madde 81", "1479", "5434", "md. 28", "madde 28", "yargıtay 10"],
  },
  maluliyet: {
    label: "Maluliyet",
    triggers: ["malul", "maluliyet", "ek-1", "hastalık listesi"],
    terms: ["md. 25", "md. 26", "md. 27", "madde 25", "madde 26", "madde 27", "maluliyet ve çalışma", "ek-1", "yargıtay 21"],
  },
  eksikPrim: {
    label: "Eksik prim tamamlama",
    triggers: ["eksik prim", "borçlan", "askerlik", "doğum", "isteğe bağlı", "yurt dışı", "prim tamamlama"],
    terms: ["md. 41", "madde 41", "yurt dışı hizmet borçlanması", "isteğe bağlı", "askerlik borçlanması", "doğum borçlanması", "1479", "2925", "2926"],
  },
  itiraz: {
    label: "Ret ve itiraz",
    triggers: ["ret", "itiraz", "dilekçe", "dilekce", "yazışma", "yazisma", "iptal", "dava"],
    terms: ["yargıtay 10", "danıştay", "ret", "itiraz", "dilekçe", "dilekce", "yazışma", "yazisma", "form", "SGK-038", "SGK-093", "talep dilekçesi", "2025/4", "2018/38", "506"],
  },
  isKazasi: {
    label: "İş kazası ve meslek hastalığı",
    triggers: ["iş kazası", "meslek hastalığı", "sürekli iş göremezlik"],
    terms: ["md. 13", "md. 14", "md. 18", "md. 19", "md. 21", "madde 13", "madde 14", "madde 18", "madde 19", "madde 21", "iş kazası ve meslek hastalığı", "yargıtay 21"],
  },
  gss: {
    label: "GSS",
    triggers: ["gss", "genel sağlık", "sağlık sigortası"],
    terms: ["genel sağlık sigortası", "2026/11"],
  },
  issizlikOdenegi: {
    label: "İşsizlik ödeneği",
    triggers: ["işsizlik", "işsizlik maaşı", "işsizlik ödeneği", "işten çıkar", "4447", "işkur", "istifa"],
    terms: ["4447", "işkur", "işsizlik ödeneği", "işsizlik maaşı", "son 120 gün", "son 3 yıl", "600 gün", "900 gün", "1080 gün"],
  },

};

export function getMevzuatLibrary() {
  if (!cachedLibrary) {
    const baseLibrary = parseMevzuatLibrary(readFileSync(libraryPath, "utf8"));
    cachedLibrary = {
      entries: [...baseLibrary.entries, ...parseDetailedMevzuatFiles(detailedLibraryPath)],
    };
  }

  return cachedLibrary;
}

export function buildMevzuatContext(profile = {}) {
  const library = getMevzuatLibrary();
  const modules = inferModules(profile);
  const rankedEntries = rankEntries(library.entries, modules, profile);
  const selectedEntries = takeUnique(rankedEntries, 12);
  const sources = selectedEntries.map(formatSource);

  return {
    modules: modules.map((moduleKey) => MODULE_RULES[moduleKey]?.label || moduleKey),
    sources,
    text: selectedEntries.map(formatContextLine).join("\n"),
  };
}

function parseMevzuatLibrary(markdown) {
  const entries = [];
  const lines = markdown.split(/\r?\n/);
  let section = "";
  let subsection = "";
  let tier = "";
  let headers = [];
  let lastArticle = null;

  for (const line of lines) {
    const heading2 = line.match(/^##\s+\d+\.\s+(.+)/);
    if (heading2) {
      section = cleanText(heading2[1]);
      subsection = "";
      tier = "";
      headers = [];
      lastArticle = null;
      continue;
    }

    const heading3 = line.match(/^###\s+(.+)/);
    if (heading3) {
      subsection = cleanText(heading3[1]);
      tier = subsection.includes("Tier 1") ? "Tier 1" : subsection.includes("Tier 2") ? "Tier 2" : "";
      headers = [];
      lastArticle = null;
      continue;
    }

    if (line.startsWith("|")) {
      const cells = line.split("|").slice(1, -1).map(cleanText);
      if (cells.every((cell) => /^-+$/.test(cell))) continue;
      if (line.includes("---")) continue;

      if (cells.some((cell) => ["Kanun No", "Yönetmelik", "Genelge", "Konu", "Kaynak", "Sistem"].includes(cell))) {
        headers = cells;
        continue;
      }

      const entry = buildTableEntry({ cells, headers, section, subsection, tier });
      if (entry) entries.push(entry);
      continue;
    }

    const article = line.match(/^- \*\*(Madde \d+|Geçici Madde \d+)\*\* — (.+)/);
    if (section.includes("5510 KANUNU") && article) {
      const articleTitle = article[1].startsWith("Geçici")
        ? article[1]
        : article[1].replace("Madde", "md.");
      lastArticle = {
        title: `5510 sayılı Kanun ${articleTitle}`,
        description: cleanText(article[2]),
        section,
        subsection,
        tier: "Madde haritası",
        module: subsection || "5510 kritik madde haritası",
        source: "sgk_mevzuat_kutuphanesi.md",
      };
      entries.push(lastArticle);
      continue;
    }

    if (lastArticle && /^\s+-\s+/.test(line)) {
      lastArticle.description = `${lastArticle.description} ${cleanText(line.replace(/^\s+-\s+/, ""))}`;
      continue;
    }

    const court = line.match(/^- \*\*(Yargıtay .+?|Danıştay .+?)\*\* — (.+)/);
    if (section.includes("YARGITAY") && court) {
      entries.push({
        title: cleanText(court[1]),
        description: cleanText(court[2]),
        section,
        subsection,
        tier: "Yargı içtihadı",
        module: inferCourtModule(court[1], court[2]),
        source: "sgk_mevzuat_kutuphanesi.md",
      });
    }
  }

  return { entries };
}

function parseDetailedMevzuatFiles(directory) {
  const entries = [];

  for (const filePath of listMarkdownFiles(directory)) {
    const markdown = readFileSync(filePath, "utf8");
    const entry = parseDetailedMevzuatFile(markdown, filePath);
    if (entry) entries.push(entry);
  }

  return entries;
}

function listMarkdownFiles(directory) {
  const files = [];

  for (const item of readdirSync(directory)) {
    const itemPath = join(directory, item);
    const stats = statSync(itemPath);
    if (stats.isDirectory()) {
      files.push(...listMarkdownFiles(itemPath));
    } else if (itemPath.endsWith(".md")) {
      files.push(itemPath);
    }
  }

  return files;
}

function parseDetailedMevzuatFile(markdown, filePath) {
  const title = markdown.match(/^#\s+(.+)/m)?.[1];
  if (!title) return null;

  const metadata = Object.fromEntries(
    [...markdown.matchAll(/^\*\*(.+?):\*\*\s*(.+)$/gm)].map((match) => [cleanText(match[1]), cleanText(match[2])]),
  );

  const body = cleanText(
    markdown
      .replace(/^#.+$/m, "")
      .replace(/^\*\*.+?\*\*.+$/gm, "")
      .replace(/^##\s+/gm, "")
      .replace(/^[-|].+$/gm, " "),
  );

  return {
    title: cleanText(title),
    description: truncate(body, 900),
    section: "Detaylı mevzuat dosyaları",
    subsection: metadata["Kaynak türü"] || "",
    tier: metadata.Tier || "Detay",
    module: metadata["Modül"] || inferModuleFromFilePath(filePath),
    source: metadata["Resmi kaynak"] || metadata["Bakanlık aynası"] || filePath,
  };
}

function buildTableEntry({ cells, headers, section, subsection, tier }) {
  if (!headers.length || cells.length < 2) return null;

  const entry = {
    title: cells[0],
    section,
    subsection,
    tier: tier || inferTierFromSubsection(subsection),
    module: inferModule({ headers, cells, section, subsection }),
    source: inferSource({ headers, cells }),
  };

  if (headers.includes("Ad")) {
    entry.description = cells[1];
    entry.critical = cells[3] || "";
  } else if (headers.includes("İçerik")) {
    entry.description = cells[3] || cells[1] || "";
    entry.critical = cells[3] || "";
  } else if (headers.includes("Modül")) {
    entry.description = cells[2] || "";
    entry.critical = cells[2] || "";
  } else if (headers.includes("Konu")) {
    entry.description = cells[2] || "";
    entry.critical = cells[2] || "";
  } else if (headers.includes("Sistem")) {
    entry.title = `Maluliyet Yönetmeliği Ek-1 - ${cells[0]}`;
    entry.description = cells[1] || "";
    entry.tier = "Ek-1";
    entry.module = "Maluliyet";
  } else {
    return null;
  }

  if (entry.section.includes("VERİ TOPLAMA")) return null;
  if (entry.title === "Konu" || entry.title === "Kaynak") return null;

  return entry;
}

function rankEntries(entries, modules, profile) {
  const selectedTerms = new Set(["5510", "sosyal sigorta işlemleri"]);
  for (const moduleKey of modules) {
    for (const term of MODULE_RULES[moduleKey]?.terms || []) {
      selectedTerms.add(term);
    }
  }

  if (profile.insuranceType === "4B") selectedTerms.add("1479");
  if (profile.insuranceType === "4C") selectedTerms.add("5434");

  return entries
    .map((entry, index) => ({ entry, index, score: scoreEntry(entry, selectedTerms, modules) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((item) => item.entry);
}

function scoreEntry(entry, terms, modules) {
  const haystack = normalize(`${entry.title} ${entry.description || ""} ${entry.critical || ""} ${entry.module || ""} ${entry.section || ""}`);
  let score = entry.tier === "Tier 1" ? 40 : 0;

  for (const term of terms) {
    if (haystack.includes(normalize(term))) score += 20;
  }

  for (const moduleKey of modules) {
    const label = MODULE_RULES[moduleKey]?.label;
    if (label && haystack.includes(normalize(label))) score += 16;

    for (const term of MODULE_RULES[moduleKey]?.terms || []) {
      if (haystack.includes(normalize(term))) score += 35;
    }
  }

  if (entry.tier === "Madde haritası") score += 12;
  if (entry.tier === "Yargı içtihadı") score += modules.includes("itiraz") ? 18 : 4;
  if (entry.tier === "Ek-1") score += modules.includes("maluliyet") || modules.includes("engelliEmeklilik") ? 18 : 0;

  return score;
}

function inferModules(profile) {
  const text = normalize([
    profile.serviceType,
    profile.question,
    profile.documentSummary,
    profile.insuranceType,
  ].filter(Boolean).join(" "));
  const modules = [];

  for (const [moduleKey, rule] of Object.entries(MODULE_RULES)) {
    if (rule.triggers.some((trigger) => text.includes(normalize(trigger)))) {
      modules.push(moduleKey);
    }
  }

  if (!modules.length || text.includes("engelli")) {
    modules.unshift("engelliEmeklilik");
  }

  return [...new Set(modules)];
}

function takeUnique(entries, limit) {
  const unique = [];
  const seen = new Set();

  for (const entry of entries) {
    const key = normalize(`${entry.title}|${entry.description || ""}`);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(entry);
    if (unique.length >= limit) break;
  }

  return unique;
}

function formatSource(entry) {
  const title = compactTitle(entry.title);
  const detail = compactDetail(entry);
  return truncate([title, detail ? `- ${detail}` : ""].filter(Boolean).join(" "), 118);
}

function formatContextLine(entry) {
  const detail = entry.critical || entry.description || "";
  return `- [${entry.tier || "Kütüphane"}${entry.module ? ` / ${entry.module}` : ""}] ${entry.title}${detail ? `: ${detail}` : ""}`;
}

function compactTitle(title) {
  return String(title || "")
    .replace(/^5510 sayılı Kanun Geçici Madde/i, "5510 Geçici Madde")
    .replace(/^5510 sayılı Kanun md\./i, "5510 md.")
    .replace("Sosyal Sigortalar ve Genel Sağlık Sigortası Kanunu", "Sosyal Sigortalar Kanunu")
    .replace("Maluliyet ve Çalışma Gücü Kaybı Tespiti İşlemleri Yönetmeliği", "Maluliyet ve Çalışma Gücü Yönetmeliği")
    .trim();
}

function compactDetail(entry) {
  const raw = cleanText(entry.critical || entry.description || "")
    .replace(/[🔴🟡⭐]/g, "")
    .replace(/\s*NOT:.+$/i, "")
    .replace(/\s*\(.+?\)\s*/g, " ")
    .trim();

  if (entry.title.includes("md. 28")) return "engelli emeklilik ve yaşlılık şartları";
  if (entry.title.includes("md. 41")) return "askerlik, doğum ve yurt dışı borçlanması";
  if (entry.title.includes("Geçici Madde 6")) return "7538 sonrası engelli emeklilik geçiş hükmü";
  if (entry.title.includes("Geçici Madde 10")) return "2008 öncesi sigortalılar için geçiş hükmü";
  if (entry.title.includes("2025/4")) return "7538 uygulaması ve 6 ay kuralı";
  if (entry.title.includes("2018/38")) return "emeklilik işlemleri ana genelgesi";
  if (entry.title.includes("Yargıtay") || entry.title.includes("Danıştay")) return raw;

  return raw;
}

function truncate(value, maxLength) {
  const clean = cleanText(value);
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trim()}…`;
}

function inferTierFromSubsection(subsection) {
  if (subsection.includes("Tier 1")) return "Tier 1";
  if (subsection.includes("Tier 2")) return "Tier 2";
  return "";
}

function inferModule({ headers, cells, section, subsection }) {
  if (headers.includes("Modül")) return cells[2] || "";
  if (subsection.includes("Her modülde") || subsection.includes("Zorunlu")) return "Tüm modüller";
  if (section.includes("EK-1")) return "Maluliyet";
  if (section.includes("YARGITAY")) return "Ret ve itiraz";
  return subsection || section;
}

function inferSource({ headers, cells }) {
  const sourceIndex = headers.findIndex((header) => header.includes("Kaynak"));
  return sourceIndex >= 0 ? cells[sourceIndex] : "sgk_mevzuat_kutuphanesi.md";
}

function inferCourtModule(title, description) {
  const text = `${title} ${description}`;
  if (text.includes("İş kazası") || text.includes("maluliyet") || text.includes("meslek")) return "İş kazası / Maluliyet";
  return "Ret ve itiraz";
}

function inferModuleFromFilePath(filePath) {
  const normalized = normalize(filePath);
  if (normalized.includes("yonetmelikler")) return "Yönetmelikler";
  if (normalized.includes("kanunlar")) return "Kanunlar";
  if (normalized.includes("genelgeler")) return "Genelgeler";
  if (normalized.includes("kararlar")) return "Yargı kararları";
  return "Mevzuat";
}

function cleanText(value) {
  return String(value || "")
    .replace(/\*\*/g, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalize(value) {
  return cleanText(value)
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i");
}
