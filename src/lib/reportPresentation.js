const DEFAULT_SUMMARY_TITLE = "Ön değerlendirme";
const DEFAULT_SOURCE_TEXT = "Kaynak belirtilmedi.";
const MAX_VISIBLE_SOURCES = 8;

export function buildSummarySections(text = "") {
  const lines = String(text || "Model özet üretmedi.")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const sections = [];
  let current = createSummarySection(DEFAULT_SUMMARY_TITLE);

  for (const line of lines) {
    if (line.startsWith("## ")) {
      if (hasSummaryContent(current)) sections.push(current);
      current = createSummarySection(line.replace(/^##\s+/, ""));
      continue;
    }

    if (line.startsWith("- ")) {
      current.items.push(line.replace(/^-\s+/, ""));
      continue;
    }

    current.paragraphs.push(line);
  }

  if (hasSummaryContent(current)) sections.push(current);

  return sections.length ? sections : [createSummarySection(DEFAULT_SUMMARY_TITLE, ["Model özet üretmedi."])];
}

export function cleanReportSources(sources = []) {
  const input = Array.isArray(sources) ? sources : [];
  const cleaned = input
    .map(cleanSourceLabel)
    .filter(Boolean);
  const unique = [...new Set(cleaned)];

  return unique.length ? unique.slice(0, MAX_VISIBLE_SOURCES) : [DEFAULT_SOURCE_TEXT];
}

function createSummarySection(title, paragraphs = []) {
  return {
    title,
    paragraphs,
    items: [],
  };
}

function hasSummaryContent(section) {
  return Boolean(section.title && (section.paragraphs.length || section.items.length));
}

function cleanSourceLabel(source) {
  return String(source || "")
    .replace(/\s+/g, " ")
    .replace(/\s+-\s+RAG özeti.*$/i, "")
    .replace(/\s+RAG özeti.*$/i, "")
    .split(/\s+-\s+/)[0]
    .replace(/\s+RAG.*$/i, "")
    .trim();
}
