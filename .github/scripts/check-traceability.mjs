#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2] ?? process.cwd();
const docsTest = path.join(root, "docs", "test");
const e2eTests = path.join(root, "e2e", "tests");

function failedIdsFromDocs() {
  const ids = new Set();
  for (const file of fs.readdirSync(docsTest).filter((name) => name.endsWith(".md"))) {
    for (const line of fs.readFileSync(path.join(docsTest, file), "utf8").split(/\r?\n/)) {
      if (!/^\|\s*TC-/.test(line)) continue;
      const cells = line.split("|").map((cell) => cell.trim());
      if (cells[10]?.includes("Failed")) ids.add(cells[1]);
    }
  }
  return ids;
}

function idsFromE2e() {
  return new Set(
    fs
      .readdirSync(e2eTests)
      .map((name) => name.match(/^(TC-[A-Z]+-\d+)/)?.[1])
      .filter(Boolean),
  );
}

function diff(left, right) {
  return [...left].filter((id) => !right.has(id)).sort();
}

const failed = failedIdsFromDocs();
const e2e = idsFromE2e();

const errors = [];
const missingFromE2e = diff(failed, e2e);
const staleInE2e = diff(e2e, failed);

if (missingFromE2e.length)
  errors.push(`Failed in docs/test but no e2e test: ${missingFromE2e.join(", ")}`);
if (staleInE2e.length)
  errors.push(`E2e test not marked failed in docs/test: ${staleInE2e.join(", ")}`);

if (errors.length) {
  console.error("TRACEABILITY: BLOCKED");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`TRACEABILITY: PASS (${failed.size} failed cases covered)`);
