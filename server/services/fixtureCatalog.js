import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const manifestPath = resolve("fixtures", "manifest.json");

export function listFixtureCatalog() {
  if (!existsSync(manifestPath)) {
    return [];
  }

  const catalog = JSON.parse(readFileSync(manifestPath, "utf8"));

  return catalog.filter((item) => existsSync(join(resolve("fixtures"), item.fileName)));
}
