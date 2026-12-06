import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../features/", import.meta.url);
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? walk(path) : path.endsWith(".feature") ? [path] : [];
});
const files = walk(root.pathname);
if (files.length === 0) throw new Error("No Gherkin feature files found.");
const ids = new Set();
const missing = [];
for (const file of files) {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  let pendingTags = [];
  for (const line of lines) {
    if (line.trim().startsWith("@")) pendingTags = line.trim().split(/\s+/);
    if (/^\s*(Scenario|Scenario Outline):/.test(line)) {
      const criterion = pendingTags.find((tag) => /^@AC-[A-Z0-9-]+$/.test(tag));
      if (!criterion) missing.push(file + ": scenario missing @AC-* traceability tag: " + line.trim());
      else ids.add(criterion.slice(1));
      pendingTags = [];
    }
  }
}
if (missing.length) throw new Error(missing.join("\n"));
console.log("BDD traceability check passed: " + ids.size + " acceptance criteria across " + files.length + " feature files.");
