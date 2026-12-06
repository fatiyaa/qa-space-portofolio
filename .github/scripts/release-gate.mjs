#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DEFAULT_FILE = "assessment/release-gate.json";

export function evaluateRelease(gate, { tag = "unknown", qualityResult = "success" } = {}) {
  const errors = [];

  if (qualityResult !== "success") {
    errors.push(`quality workflow result is ${qualityResult}`);
  }

  if (!gate || typeof gate !== "object") {
    errors.push("release gate file is missing or invalid");
    return { status: "BLOCKED", errors };
  }

  if (gate.decision !== "releasable") {
    errors.push(`release decision is ${gate.decision ?? "missing"}`);
  }

  const openBlockers = (gate.blockers ?? []).filter((b) => b.status !== "closed");
  for (const blocker of openBlockers) {
    errors.push(
      `${blocker.id} (${blocker.severity}) is ${blocker.status ?? "open"}: ${blocker.summary} [owner: ${blocker.owner ?? "unassigned"}]`,
    );
  }

  for (const accepted of gate.acceptedRisks ?? []) {
    if (!accepted.owner || !accepted.mitigation) {
      errors.push(
        `${accepted.id} is risk-accepted without a named owner and mitigation`,
      );
    }
  }

  return { status: errors.length === 0 ? "RELEASABLE" : "BLOCKED", errors };
}

function main() {
  const file = process.env.RELEASE_GATE_FILE ?? DEFAULT_FILE;
  const tag = process.env.RELEASE_TAG ?? process.env.GITHUB_REF_NAME ?? "unknown";
  const qualityResult = process.env.QUALITY_RESULT ?? "success";

  let gate;
  try {
    gate = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    console.error(`Could not read ${file}: ${error.message}`);
    gate = null;
  }

  const result = evaluateRelease(gate, { tag, qualityResult });
  const lines = [
    `## Release gate: ${tag}`,
    "",
    result.status === "RELEASABLE"
      ? "**RELEASABLE**"
      : "**BLOCKED**",
    "",
  ];

  if (result.errors.length > 0) {
    lines.push("Reasons:", "");
    for (const error of result.errors) lines.push(`- ${error}`);
    lines.push("");
  } else {
    lines.push("All CI gates passed and no P0/P1 blocker is open.", "");
  }

  lines.push("Decision record: `assessment/03-release-decision.md`", "");

  const summary = lines.join("\n");
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  }
  console.log(summary);

  if (result.status !== "RELEASABLE") {
    process.exit(1);
  }
}

if (
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href ===
    pathToFileURL(fileURLToPath(import.meta.url)).href
) {
  main();
}
