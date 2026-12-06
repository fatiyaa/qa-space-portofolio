# Release notes — v1.0.0

> **Status: RELEASABLE — approved for production.**
> Release decision: [`assessment/03-release-decision.md`](assessment/03-release-decision.md)
> Tag: `v1.0.0`
> Release gate: GitHub Actions workflow **Release gate**, triggered by the tag.

## What this version claims to deliver

This is the first release of the AI Interview platform with the audit findings
from [`assessment/01-audit.md`](assessment/01-audit.md) fixed and covered by a
runnable regression suite.

## Audit fixes

The audit IDs below match the current numbering in
[`assessment/01-audit.md`](assessment/01-audit.md).

- **AUD-001 (P0)** — Direct portfolio routes (`export`, `fitgap`,
  `regenerate_fitgap`, `show_fitgap`) are tenant-scoped. A foreign portfolio ID
  returns `404`.
- **AUD-002 (P1)** — Assessment and vacancy skills preserve taxonomy `skill_id`
  and `scope_exclude`. Legacy non-custom rows are backfilled by label.
- **AUD-003 (P1)** — Assessment and vacancy lists expose pagination and can
  reach records beyond the first page.
- **AUD-004 (P1)** — Fit/gap renders the required level from `expected_level`.
- **AUD-005 (P1)** — Deleting an assessment with sessions is refused with
  `422`, and the record remains.
- **AUD-006 (P1)** — An `error` session can be re-ended with a manual reason.
- **AUD-007 (P1)** — Self-service signup exists at `/signup` and
  `POST /api/v1/signup`. Signup always creates a non-privileged `user`; a
  caller cannot request `admin`.
- **AUD-008 (P1)** — Fit/gap is rejected for a vacancy with zero expected
  skills.
- **AUD-009 (P2)** — Fit/gap comparisons include `is_override`, so a human
  override is visible.
- **AUD-010 (P2)** — Export rejects an unknown vacancy with `404`.
- **AUD-011 (P2)** — Vacancy forms show the selected taxonomy anchor and the
  full L1–L5 anchor list.

## Delivery and quality-system changes

- Unknown API routes return JSON `404` instead of an environment-specific HTML
  error page.
- Vacancy edits invalidate and regenerate existing fit/gap reports so a stale
  report cannot be served as current.
- The Playwright regression net runs against a real API, database, Redis, and
  Sidekiq worker in CI. It covers 170 cases across 14 functional modules.
- A tag-triggered **Release gate** workflow runs the same quality gates as pull
  requests and publishes a `RELEASABLE` / `BLOCKED` summary tied to the tag.
- The pull-request gate checks linked inputs, acceptance criteria, design plan,
  Definition of Done, and that a source change includes a test change.
- An accepted risk without a named owner and mitigation fails the release gate.

## Verification

- Full Playwright regression net: **170 passed**.
- Web production build: **passed**.
- Gate-script tests: **11/11 passed**.
- Documentation/test traceability: **passed**.
- Release gate: **RELEASABLE** (no open P0/P1 in audit scope).

## Scope

This release decision uses `assessment/01-audit.md` and `e2e/tests/` as the
source of truth. `docs/spec/risk-register.md` is outdated and is not used for
this decision.

## Upgrade notes

This release includes a database migration:

- `20261206000000_backfill_taxonomy_skill_ids.rb` backfills taxonomy `skill_id`
  for legacy non-custom assessment and vacancy skills by unique label match.

Run migrations before starting the API.
