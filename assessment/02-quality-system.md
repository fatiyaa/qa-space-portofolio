# 02 — Quality system

> Scope: the workflow gate and regression net for the AI Interview Platform.
> Baseline: the 15 failed verdicts in `docs/test/`.
> This document explains what was built, how to run it, and what it does not cover.

## What this net is

Two halves, one purpose: make missing inputs and known regressions visible before a human has to look.

1. **Workflow gate** — a pull request cannot turn green without linked inputs, acceptance criteria, a design plan, a completed Definition of Done, and a test change for source changes.
2. **Regression net** — Playwright cases that assert the documented target behaviour for every failed case in `docs/test`, including persisted data, not just rendered text.
3. **CI runner** — GitHub Actions runs the gate unit tests, the pull-request gate, and the full browser regression net on every pull request and on every push to `main`.

The net is deliberately small. Fifteen failing cases cover the 15 failed `docs/test` verdicts; there is no attempt to chase a coverage percentage over trivial code.

## Definition of Ready / Done

The pull request template is the input contract. The CI gate parses it and blocks when any required input is missing or is still a placeholder.

Required before the gate passes:

| Input | Gate rule |
|---|---|
| Linked spec / PRD | A URL, a `docs/` markdown path, or a requirement/test ID such as `AUTH-01` or `TC-ASMT-009` |
| Acceptance criteria / test scenarios | At least two concrete items, or one `Given / When / Then` scenario |
| Solution / design plan | At least a short plan naming the affected layers (`api/`, `web/`, database, worker, etc.) |
| Test change | Required when `api/app`, `api/config`, `api/db`, `api/lib`, `web/src`, or a dependency file changes. Docs-only changes are exempt. |
| Definition of Done | Every checklist item must be checked |

`No inputs, no green` is literal: placeholder values (`TBD`, `N/A`, `None`, empty sections, HTML comments) fail. There is no bypass label and no force-green switch.

Files:

- `.github/pull_request_template.md`
- `.github/scripts/quality-gate.mjs`
- `.github/scripts/quality-gate.test.mjs`
- `.github/scripts/check-traceability.mjs`
- `.github/workflows/quality.yml`

## What each check protects

| Check | Protects against | Failure signal |
|---|---|---|
| Gate unit tests | The gate silently accepting malformed PR input | `node --test .github/scripts/quality-gate.test.mjs` |
| Traceability check | Failed docs and e2e net drifting apart | `node .github/scripts/check-traceability.mjs` |
| Linked-input check | Work starting from a ghost spec | `Linked spec / PRD needs a URL, docs path, or requirement/test ID` |
| Acceptance-criteria check | "Done" with no observable outcome | `Acceptance criteria needs at least two concrete items...` |
| Design-plan check | Code changes with no stated data/API/UI plan | `Solution / design plan needs a short plan naming affected layers` |
| Test-change check | Source changes with no regression evidence | `Source change has no added or updated test file` |
| Definition-of-Done check | PRs that skip the input checklist | `Definition of Done has N unchecked item(s)` |
| Web typecheck and build | TypeScript/import errors reaching a regression run | `npm run build --prefix web` |
| Playwright regression net | Known defects returning silently | One failing test per failed `docs/test` case |
| E2E data assertions | UI looking correct while storage is wrong | Tests read back API/DB state, not only the screen |

## Risk coverage map

Every case in the net maps to a failed `docs/test` verdict and to a risk-carrying path.

| Failed test(s) | Risk protected | Path protected | What the check proves |
|---|---|---|---|
| `TC-TAX-009`, `TC-VAC-015` | Taxonomy identity persistence | UI → API → DB skill persistence | `skill_id` and `scope_exclude` survive save and read-back |
| `TC-ASMT-032`, `TC-VAC-013` | Pagination reachability | List API pagination → UI | Page controls are driven by API `meta`; older records are reachable |
| `TC-FIT-020` | Required level contract | Fit/gap API contract → table | Required level renders from the field the API actually sends |
| `TC-FIT-021` | Override visibility | Override persistence → report | Human override is visible in the comparison |
| `TC-ASMT-009` | Delete guard integrity | Delete guard | Refused delete is reported and the record still exists |
| `TC-END-014` | Session end state | Session end state machine | `error` → `manual_assessor` upgrade is accepted |
| `TC-INV-010` | Invite routing | Invite URL construction | `invite_url` uses the web base and the link loads |
| `TC-AUTH-022` | Signup journey | Signup route + API | Signup page and endpoint exist and create an account |
| `TC-FIT-018` | Empty-vacancy validation | Empty-vacancy validation | Empty vacancy is rejected before a job is queued |
| `TC-OPS-007`, `TC-OPS-008` | CORS policy | CORS edge | Configured origin is echoed; unknown origin gets no header |
| `TC-EXP-009` (JSON + PDF) | Export error contract | Export error contract | Unknown vacancy is rejected, not silently omitted |
| `TC-VAC-014` | Vacancy level guidance | Vacancy form | Selected L1–L5 anchor text is visible and persists |

Data-integrity checks are explicit in the taxonomy, delete, and model-backed cases. Passed cases that were removed from `docs/test` were also removed from the net, so a green run means the current failed set is covered.

## How to run it

Prerequisites: Ruby `3.3.2`, Node 20+, PostgreSQL, Redis. API and web must be running for Playwright.

### Gate script only

```bash
node --test .github/scripts/quality-gate.test.mjs
node .github/scripts/check-traceability.mjs

PR_BODY="$(cat pr-body.md)" \
CHANGED_FILES="api/app/controllers/example.rb
e2e/tests/TC-EXAMPLE/test.spec.ts" \
node .github/scripts/quality-gate.mjs
```

The script also accepts `CHANGED_FILES_FILE` when a newline-separated file is easier than an environment variable.

### Browser regression net

```bash
cd e2e
npm ci
npx playwright test
```

Run one case or module:

```bash
npx playwright test --grep TC-FIT
npx playwright test --grep TC-ASMT-009
```

`global-setup.ts` seeds isolated `E2E-<timestamp>` fixtures and writes a login token to `.run/storage.json`. The seed uses a stub Gemini client, so AI availability is not a test dependency.

### Full CI behaviour

`.github/workflows/quality.yml` runs:

- `Gate script tests` on every pull request and `main` push.
- `Definition of Ready / Done` on every pull request, including edits, so the body is re-checked after the author changes it.
- `Web typecheck and build` on every pull request and `main` push.
- `Playwright regression net` on every pull request and `main` push, against a PostgreSQL/Redis service stack and the real API/web processes.

To make the gate a real merge block, enable branch protection on `main` and require these checks: `Gate script tests`, `Definition of Ready / Done`, `Web typecheck and build`, and `Playwright regression net`.

## Current state and red-to-green

The net is intentionally red. The current run has 16 failing tests over 15 test files (`TC-EXP-009` has JSON and PDF variants), matching the 15 failed verdicts in `docs/test`. CI red is the expected state until step 3 fixes the defects.

No check was weakened to make this document look green. Fixes must flip the checks by changing the product code, not by deleting assertions.

The red-to-green record belongs in the commits that follow: one failing test before a fix, the same test passing after it, with the regression kept in place. That section will be updated as fixes land.

## How to extend it

1. Mark the test case `❌ Failed` in `docs/test/` with its evidence.
2. Add one Playwright file at `e2e/tests/TC-<MODULE>-<NNN>-<slug>/test.spec.ts`.
3. Assert the documented target behaviour, not current behaviour.
4. Assert persisted state through the API or database when the risk is data integrity.
5. Add fixtures to `e2e/fixtures/seed.rb` and their IDs to `e2e/lib/fixtures.ts`; the seed is append-only.
6. Register the case in `e2e/README.md`.
7. Run `npx playwright test --grep TC-...` until it fails for the right reason.

The gate script is extended by adding a new section rule in `quality-gate.mjs`, a failing and passing case in `quality-gate.test.mjs`, and — if it should block merges — the same check must remain enforced in the workflow.

## Deliberately not covered

- **Coverage percentage.** No line or branch target. The suite targets risk-carrying paths, not trivial getters/components.
- **Performance, load, accessibility, browser matrix.** Not part of the current functional risk set.
- **Gemini output quality.** The fit/gap fixture uses a deterministic stub; narrative quality is a separate product concern.
- **WebSocket interview/audio streaming.** No stable deterministic harness yet; covered by the broader `docs/test/IV-*` cases until one exists.
- **Release gating on tags.** This document covers the change and merge net; tag/release gating is a separate release-process task.
- **PRs outside GitHub.** The gate uses the GitHub pull request body and Actions; another forge needs an equivalent adapter.

## Assumptions made

- GitHub Actions is the CI provider; branch protection is a repository setting, not a file in this repo.
- The regression net runs on Chrome only because the failures are contract/data defects, not rendering differences.
- Docs-only changes do not need a test file; any change under `api/` or `web/src/` does.
- A source change that adds a test anywhere the net recognises (`e2e/tests`, `api/spec`, `tests`, `__tests__`, `_spec.rb`, `test_*.py`) satisfies the test-change rule. The test still has to be meaningful; CI cannot judge intent, only presence.
- The existing `docs/spec`, `docs/test`, and `e2e/README.md` are the project context. The failed verdicts in `docs/test` are the source of truth for the current red set; the test files are the executable copy of that context.
