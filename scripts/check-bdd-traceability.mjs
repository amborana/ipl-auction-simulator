import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../features/", import.meta.url);
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? walk(path) : path.endsWith(".feature") ? [path] : [];
});
const files = walk(root.pathname);
if (files.length === 0) throw new Error("No Gherkin feature files found.");

const docsDirectory = new URL("../docs/", import.meta.url);
const criteriaPaths = readdirSync(docsDirectory)
  .filter((name) => /^PHASE_\\d+_ACCEPTANCE_CRITERIA\\.md$/.test(name))
  .map((name) => new URL("../docs/" + name, import.meta.url));
if (criteriaPaths.length === 0) throw new Error("No phase acceptance-criteria registers found.");
const criteriaEntries = criteriaPaths.map((path) => ({ path, text: readFileSync(path, "utf8") }));
const documentedIds = new Set(criteriaEntries.flatMap(({ text }) =>
  [...text.matchAll(/\\b(AC-[A-Z0-9-]+)\\b/g)].map((match) => match[1])));
const ids = new Set();
const missing = [];

for (const file of files) {
  const lines = readFileSync(file, "utf8").split(/\\r?\\n/);
  let pendingTags = [];
  for (const line of lines) {
    if (line.trim().startsWith("@")) pendingTags = line.trim().split(/\\s+/);
    if (/^\\s*(Scenario|Scenario Outline):/.test(line)) {
      const criterion = pendingTags.find((tag) => /^@AC-[A-Z0-9-]+$/.test(tag));
      if (!criterion) missing.push(file + ": scenario missing @AC-* traceability tag: " + line.trim());
      else ids.add(criterion.slice(1));
      pendingTags = [];
    }
  }
}
for (const id of documentedIds) if (!ids.has(id)) missing.push("Acceptance criterion " + id + " has no executable Gherkin scenario.");
for (const id of ids) if (!documentedIds.has(id)) missing.push("Gherkin scenario references undocumented acceptance criterion " + id + ".");

const tableRows = criteriaEntries.flatMap(({ text }) =>
  text.split(/\\r?\\n/).filter((line) => /^\\|\\s*AC-[A-Z0-9-]+\\s*\\|/.test(line)));
for (const row of tableRows) {
  const cells = row.split("|").slice(1, -1).map((cell) => cell.trim());
  const id = cells[0];
  const unitRef = cells[3]?.match(/\\x60([^\\x60]+)\\x60/)?.[1] ?? cells[3];
  const seleniumRef = cells[4]?.match(/\\x60([^\\x60]+)\\x60/)?.[1] ?? cells[4];
  if (!unitRef || !existsSync(new URL("../prototype/test/" + unitRef, import.meta.url))) {
    missing.push(id + " references a missing unit/property test file: " + unitRef);
  }
  if (/Domain-only/i.test(seleniumRef ?? "")) continue;
  if (!seleniumRef || !existsSync(new URL("../prototype/selenium/" + seleniumRef, import.meta.url))) {
    missing.push(id + " references a missing Selenium journey: " + seleniumRef);
    continue;
  }
  const seleniumSource = readFileSync(new URL("../prototype/selenium/" + seleniumRef, import.meta.url), "utf8");
  if (!seleniumSource.includes("@" + id)) missing.push(id + " is not tagged in its Selenium coverage manifest.");
  if (/\\b(?:it|test|describe)\\.skip\\s*\\(/.test(seleniumSource)) missing.push("Selenium journey contains skipped tests: " + seleniumRef);
}

if (missing.length) throw new Error(missing.join("\\n"));
console.log("BDD/unit/Selenium traceability check passed: " + ids.size + " acceptance criteria across " + files.length + " feature files and " + criteriaPaths.length + " phase registers.");
