import { existsSync, readFileSync, writeFileSync } from "node:fs";

export function loadLocalEnv(path) {
  if (!existsSync(path)) return;

  const lines = readFileSync(path, "utf8").split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

export function setLocalEnvValue(path, key, value) {
  const quotedValue = `"${String(value).replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`;
  const lines = existsSync(path) ? readFileSync(path, "utf8").split(/\r?\n/) : [];
  let wasUpdated = false;

  const nextLines = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.startsWith(`${key}=`)) {
      return line;
    }

    wasUpdated = true;
    return `${key}=${quotedValue}`;
  });

  if (!wasUpdated) {
    nextLines.push(`${key}=${quotedValue}`);
  }

  writeFileSync(path, `${nextLines.filter((line, index) => line || index < nextLines.length - 1).join("\n")}\n`, "utf8");
}

export function getPortFromUrl(value) {
  if (!value) return "";

  try {
    return new URL(value).port;
  } catch {
    return "";
  }
}
