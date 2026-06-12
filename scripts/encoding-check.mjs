import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const ignoredDirs = new Set(["node_modules", "dist", ".tmp", "output", ".git"]);
const checkedExtensions = new Set([".css", ".html", ".js", ".jsx", ".json", ".md", ".mjs"]);
const mojibakeLeadBytes = ["\\u00c3", "\\u00c4", "\\u00c5", "\\u00c2"];
const mojibakeTrailBytes = "[\\u0080-\\u00bf\\u0152\\u0153\\u0160\\u0161\\u0178\\u017d\\u017e\\u2013\\u2014]";
const mojibakeSmartPunctuation = "\\u00e2[\\u0080-\\u009f\\u20ac\\u201a-\\u201e\\u2020-\\u2026\\u2030\\u2122]";
const mojibakePattern = new RegExp(
  `(?:${mojibakeLeadBytes.map((lead) => `${lead}${mojibakeTrailBytes}`).join("|")}|${mojibakeSmartPunctuation})`,
);

export function findEncodingIssues(scanRoot = root) {
  const failures = [];

  for (const file of walk(scanRoot)) {
    if (!checkedExtensions.has(getExtension(file))) continue;

    const text = readFileSync(file, "utf8");
    if (text.includes("\uFFFD")) {
      failures.push({ file, reason: "replacement-character" });
      continue;
    }

    if (mojibakePattern.test(text)) {
      failures.push({ file, reason: "mojibake" });
    }
  }

  return failures;
}

if (isDirectRun()) {
  const failures = findEncodingIssues(root);

  if (failures.length > 0) {
    console.error("UTF-8 okuma sırasında bozuk veya mojibake karakter bulundu:");
    for (const failure of failures) {
      console.error(`- ${failure.file} (${failure.reason})`);
    }
    process.exitCode = 1;
  }
}

function* walk(dir) {
  for (const item of readdirSync(dir)) {
    if (ignoredDirs.has(item)) continue;

    const path = join(dir, item);
    const stats = statSync(path);
    if (stats.isDirectory()) {
      yield* walk(path);
    } else {
      yield path;
    }
  }
}

function getExtension(file) {
  const index = file.lastIndexOf(".");
  return index >= 0 ? file.slice(index) : "";
}

function isDirectRun() {
  if (!process.argv[1]) return false;
  return fileURLToPath(import.meta.url) === resolve(process.argv[1]);
}
