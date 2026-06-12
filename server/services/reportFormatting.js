const DEFAULT_SOURCE_TEXT = "Kaynak belirtilmedi.";
const MAX_VISIBLE_SOURCES = 8;

export function cleanReportSources(sources = []) {
  const input = Array.isArray(sources) ? sources : [];
  const cleaned = input
    .map(cleanSourceLabel)
    .filter(Boolean);
  const unique = [...new Set(cleaned)];

  return unique.length ? unique.slice(0, MAX_VISIBLE_SOURCES) : [DEFAULT_SOURCE_TEXT];
}

export function cleanReportMarkdownSources(markdown = "") {
  const seen = new Set();
  let isSourceSection = false;

  return String(markdown || "")
    .split(/\r?\n/)
    .map((line) => {
      if (/^##\s+/.test(line)) {
        isSourceSection = /^##\s+Dayanaklar/i.test(line.trim());
        return line;
      }

      if (!isSourceSection || !line.trim().startsWith("- ")) return line;

      const label = cleanSourceLabel(line.replace(/^-\s+/, ""));
      if (!label || seen.has(label)) return "";
      seen.add(label);
      return `- ${label}`;
    })
    .filter((line, index, lines) => line || lines[index - 1] !== "")
    .join("\n");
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
