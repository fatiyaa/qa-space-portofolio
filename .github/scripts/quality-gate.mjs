#!/usr/bin/env node
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const SECTION = {
  spec: "linked spec / prd",
  acceptance: "acceptance criteria / test scenarios",
  design: "solution / design plan",
  dod: "definition of done",
};

const PLACEHOLDERS = new Set([
  "",
  "-",
  "n/a",
  "na",
  "none",
  "tbd",
  "todo",
  "_no response_",
]);

const TEST_FILE =
  /(^|\/)(e2e\/tests|api\/spec|web\/tests|tests?)\/.+\.(spec|test)\.(ts|tsx|js|jsx|mjs|cjs)$|_spec\.rb$|(^|\/)test_.*\.py$/i;
const SOURCE_FILE =
  /^api\/(app|config|db|lib)\/|^web\/src\/|^api\/Gemfile(\.lock)?$|^web\/package(-lock)?\.json$/i;

export function stripComments(body) {
  return String(body ?? "").replace(/<!--[\s\S]*?-->/g, "");
}

export function parseSections(body) {
  const sections = new Map();
  let current = null;
  for (const line of stripComments(body).split(/\r?\n/)) {
    const heading = line.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      current = heading[1].trim().toLowerCase();
      sections.set(current, []);
    } else if (current) {
      sections.get(current).push(line);
    }
  }
  return new Map(
    [...sections].map(([name, lines]) => [name, lines.join("\n").trim()]),
  );
}

function isPlaceholder(value) {
  return PLACEHOLDERS.has(String(value ?? "").trim().toLowerCase());
}

function hasLinkedInput(value) {
  if (isPlaceholder(value)) return false;
  return (
    /https?:\/\/[^\s)]+/i.test(value) ||
    /(^|\s)docs\/[^\s)]+\.md\b/i.test(value) ||
    /\b(TC-[A-Z]+-\d+|[A-Z]{2,}-\d+)\b/i.test(value)
  );
}

function hasAcceptanceCriteria(value) {
  if (isPlaceholder(value)) return false;
  const bullets = value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^([-*]|\d+\.)\s+\S/.test(line));
  const givenWhenThen = /given\b[\s\S]{1,300}?when\b[\s\S]{1,300}?then\b/i.test(value);
  return givenWhenThen || bullets.length >= 2;
}

function hasDesignPlan(value) {
  if (isPlaceholder(value) || value.length < 80) return false;
  return /\b(api|web|e2e|database|migration|worker|controller|component|service|docs)\b/i.test(
    value,
  );
}

function dodState(value) {
  const boxes = [...String(value ?? "").matchAll(/^\s*-\s*\[([ xX])\]/gm)];
  return {
    total: boxes.length,
    unchecked: boxes.filter((match) => match[1].toLowerCase() !== "x").length,
  };
}

export function hasTestChange(files) {
  return files.some((file) => TEST_FILE.test(file));
}

export function isSourceChange(files) {
  return files.some((file) => SOURCE_FILE.test(file));
}

export function evaluate({ body, changedFiles }) {
  const errors = [];
  const sections = parseSections(body);
  const files = changedFiles.map((file) => file.trim()).filter(Boolean);

  const spec = sections.get(SECTION.spec);
  if (spec === undefined) errors.push("Missing section: ## Linked spec / PRD");
  else if (!hasLinkedInput(spec))
    errors.push("Linked spec / PRD needs a URL, docs path, or requirement/test ID");

  const acceptance = sections.get(SECTION.acceptance);
  if (acceptance === undefined) errors.push("Missing section: ## Acceptance criteria / test scenarios");
  else if (!hasAcceptanceCriteria(acceptance))
    errors.push("Acceptance criteria needs at least two concrete items or a Given/When/Then scenario");

  const design = sections.get(SECTION.design);
  if (design === undefined) errors.push("Missing section: ## Solution / design plan");
  else if (!hasDesignPlan(design))
    errors.push("Solution / design plan needs a short plan naming affected layers");

  const dod = sections.get(SECTION.dod);
  if (dod === undefined) {
    errors.push("Missing section: ## Definition of Done");
  } else {
    const state = dodState(dod);
    if (state.total === 0) errors.push("Definition of Done needs its checklist");
    else if (state.unchecked > 0)
      errors.push(`Definition of Done has ${state.unchecked} unchecked item(s)`);
  }

  if (isSourceChange(files) && !hasTestChange(files)) {
    errors.push("Source change has no added or updated test file");
  }

  return { ok: errors.length === 0, errors, changedFiles: files };
}

function changedFilesFromEnv() {
  if (process.env.CHANGED_FILES_FILE) {
    return fs
      .readFileSync(process.env.CHANGED_FILES_FILE, "utf8")
      .split(/\r?\n/);
  }
  return String(process.env.CHANGED_FILES ?? "").split(/\r?\n/);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const result = evaluate({
    body: process.env.PR_BODY ?? "",
    changedFiles: changedFilesFromEnv(),
  });

  if (result.ok) {
    console.log("QUALITY GATE: PASS");
    console.log(`Changed files checked: ${result.changedFiles.length}`);
    process.exit(0);
  }

  console.error("QUALITY GATE: BLOCKED");
  for (const error of result.errors) console.error(`- ${error}`);
  console.error(
    "Fix the pull request inputs. Do not bypass by deleting the gate or weakening a test.",
  );
  process.exit(1);
}
