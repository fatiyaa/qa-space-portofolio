# Release decision — v1.0.0

## Decision

**RELEASABLE. Ship v1.0.0.**

The release covers the 11 findings in [`01-audit.md`](01-audit.md). All 11 are
fixed, and every failed audit case is covered by the Playwright regression net.
The quality gates pass and no P0 or P1 finding remains open inside this release
scope.

Scope note: this decision uses `01-audit.md` and `e2e/tests/` as the source of
truth. `docs/spec/risk-register.md` is outdated and is not used for this
decision.

## Release identity

| Item | Value |
|---|---|
| Release | `v1.0.0` |
| Source | PR [#1](https://github.com/fatiyaa/qa-space-portofolio/pull/1) (`fix/audit-findings-001-011`) plus the signup-authorization hardening commit `cefc56c` |
| Release notes | [`RELEASE_NOTES.md`](../RELEASE_NOTES.md) |
| Machine-readable gate input | [`release-gate.json`](release-gate.json) |
| Release workflow | [`.github/workflows/release.yml`](../.github/workflows/release.yml) |
| Decision owner | `fatiyaa` (platform maintainer) |
| Gate status | **RELEASABLE** — no open P0/P1 in scope |

A `v*` tag triggers the **Release gate** workflow. It runs the same quality
workflow used by pull requests and publishes a `RELEASABLE` or `BLOCKED`
summary tied to the tag.

## What the gate checked

| Check | What it proves | Result |
|---|---|---|
| Definition of Ready / Done gate | A pull request carries a linked spec, at least two acceptance criteria, a design plan, a completed DoD, and a test change for source changes | Passed on the merged PR |
| Gate-script tests | The workflow gate itself rejects malformed or missing inputs | 11/11 passed |
| Documentation traceability | `docs/test/` test IDs and the Playwright suite stay in sync | Passed |
| Web typecheck and production build | TypeScript and Vite can build the release | Passed |
| Playwright regression net | 170 cases across 14 functional modules run against a real API, PostgreSQL, Redis, Sidekiq, seeded data, and the browser | 170/170 passed on the pre-tag run |
| Release gate | The machine-readable decision has no open blocker | **RELEASABLE** |

## What the gate found

### Audit findings fixed in the merged PR

| ID | Severity | Defect | Fix | Regression check |
|---|---|---|---|---|
| `AUD-001` | P0 | Direct portfolio routes were not tenant-scoped; a foreign tenant could export another tenant's portfolio | Scope `export`, `fitgap`, `regenerate_fitgap`, and `show_fitgap` through the session tenant; foreign IDs return `404` (`e99c21f`) | `TC-EXP-008` plus tenant-scoping checks on every direct portfolio route (`25ef4e8`) |
| `AUD-002` | P1 | The UI dropped taxonomy `skill_id` and `scope_exclude`, storing `NULL` | Preserve both fields in the picker and types; backfill legacy non-custom rows by unique label (`30f085f`, migration `20261206000000`) | `TC-TAX-009`, `TC-VAC-015` |
| `AUD-003` | P1 | Assessment and vacancy lists ignored API pagination, hiding records after the first page | Add page state and Previous/Next controls driven by API `meta` (`63296c6`) | `TC-ASMT-032`, `TC-VAC-013` |
| `AUD-004` | P1 | Fit/gap read `required_level` while the API sent `expected_level`, so every required level rendered undefined | Read `expected_level` in the comparison table and type (`565baaa`) | `TC-FIT-020` |
| `AUD-005` | P1 | Deleting an assessment with sessions returned `200` while the record remained | Return a controlled `422` when the delete guard blocks destruction (`b124491`) | `TC-ASMT-009` |
| `AUD-006` | P1 | An `error` session could not be re-ended with a manual reason | Allow the documented `error` → `manual_assessor` / `manual_candidate` upgrade before the already-ended guard (`3bc564b`) | `TC-END-014` |
| `AUD-007` | P1 | Self-service signup route and endpoint were missing | Add `/signup` and `POST /api/v1/signup` (`06426b7`); never grant a caller-supplied role, so signup cannot mint an admin token (`cefc56c`) | `TC-AUTH-022` |
| `AUD-008` | P1 | An empty vacancy could queue a fit/gap report | Reject a vacancy with zero expected skills before enqueueing (`a6117c9`) | `TC-FIT-018` |
| `AUD-009` | P2 | Fit/gap never returned `is_override`, so human overrides were invisible | Include `is_override` in the comparison payload and type (`63f63a1`) | `TC-FIT-021` |
| `AUD-010` | P2 | Export silently ignored an unknown vacancy and returned `200` | Reject an unknown vacancy with `404` (`655fb2e`) | `TC-EXP-009` (JSON and PDF) |
| `AUD-011` | P2 | Vacancy forms showed L1–L5 labels without the taxonomy anchor descriptions | Show the selected anchor and the full L1–L5 anchor list (`009a9ca`) | `TC-VAC-014` |

The Playwright specs in [`e2e/tests/`](../e2e/tests/) are the executable copy of
the documented target behaviour. Each audit case asserts persisted or computed
state through the API, not only the rendered screen.

### Open blockers

None. No P0 or P1 finding in the audit scope remains open. The three P2
findings (`AUD-009`, `AUD-010`, `AUD-011`) are also fixed.

## Risk ownership

No open P0/P1 remains in scope, so no risk acceptance is required for this
release. The accountable owner is **`fatiyaa`** (platform maintainer).

This decision covers the audited scope only. Product areas outside
`01-audit.md` were not re-assessed for this release.

## What this gate does not cover

- Performance, load, soak, and accessibility testing.
- A browser or device matrix. The suite runs Chrome because the known failures
  are contract and data defects, not rendering differences.
- Gemini narrative quality. Fit/gap fixtures use a deterministic stub.
- WebSocket audio streaming and interview audio quality. These remain covered
  by the broader `docs/test/IV-*` cases, not a deterministic E2E harness.
- Non-GitHub forges. The workflow gate depends on the GitHub pull request body
  and Actions.

## Recommendation

Ship `v1.0.0`. The audit fixes are real, covered, and verified by the
regression net. Keep the tag-triggered release gate in place for the next
release.

## Post-release checks

1. Run the tag-triggered **Release gate** and confirm it reports `RELEASABLE`.
2. Apply the taxonomy backfill migration before starting the API.
3. Keep the regression net and workflow gate intact. Do not turn a failing
   check green by deleting or weakening it.

## Reproduce this decision

```bash
node --test .github/scripts/quality-gate.test.mjs
node .github/scripts/check-traceability.mjs
node .github/scripts/release-gate.mjs
```

`release-gate.mjs` prints `RELEASABLE` and exits zero when the decision is
`releasable` and no blocker is open. The full Playwright net runs with:

```bash
cd e2e
npx playwright test
```
