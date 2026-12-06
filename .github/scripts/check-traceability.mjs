#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2] ?? process.cwd();
const docsTest = path.join(root, "docs", "test");
const e2eTests = path.join(root, "e2e", "tests");

function docsIds() {
  const documented = new Set();
  const failed = new Set();
  for (const file of fs.readdirSync(docsTest).filter((name) => name.endsWith(".md"))) {
    for (const line of fs.readFileSync(path.join(docsTest, file), "utf8").split(/\r?\n/)) {
      if (!/^\|\s*TC-/.test(line)) continue;
      const cells = line.split("|").map((cell) => cell.trim());
      if (!cells[1]) continue;
      documented.add(cells[1]);
      if (cells[10]?.includes("Failed")) failed.add(cells[1]);
    }
  }
  return { documented, failed };
}

function specFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return specFiles(full);
    return entry.name.endsWith(".spec.ts") ? [full] : [];
  });
}

function idsFromE2e() {
  const ids = new Set();
  for (const file of specFiles(e2eTests)) {
    for (const match of fs.readFileSync(file, "utf8").matchAll(/TC-[A-Z]+-\d{3}/g)) {
      ids.add(match[0]);
    }
  }
  return ids;
}

const { documented, failed } = docsIds();
const e2e = idsFromE2e();

const missingFromE2e = [...failed].filter((id) => !e2e.has(id)).sort();
const staleInE2e = [...e2e].filter((id) => !documented.has(id)).sort();

const errors = [];
if (missingFromE2e.length)
  errors.push(`Failed in docs/test but no e2e test: ${missingFromE2e.join(", ")}`);
if (staleInE2e.length)
  errors.push(`E2e test references an unknown docs/test case: ${staleInE2e.join(", ")}`);

if (errors.length) {
  console.error("TRACEABILITY: BLOCKED");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`TRACEABILITY: PASS (${failed.size} failed cases covered)`);
