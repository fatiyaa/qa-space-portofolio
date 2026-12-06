# Release notes — v1.0.0

> **Status: BLOCKED — not approved for production.**
> Release decision: [`assessment/03-release-decision.md`](assessment/03-release-decision.md)
> Tag: `v1.0.0`
> Release gate: GitHub Actions workflow **Release gate**, triggered by the tag.

## What this version claims to deliver

This is the first release candidate of the AI Interview platform with the
audit findings from `assessment/01-audit.md` fixed and covered by a runnable
regression suite.

### Audit fixes

- **AUD-001** — Direct portfolio routes (`export`, `fitgap`, `regenerate_fitgap`,
  `show_fitgap`) are tenant-scoped. A foreign portfolio ID returns `404`.
- **AUD-002** — Assessment and vacancy skills preserve taxonomy `skill_id` and
  `scope_exclude`. Legacy non-custom rows are backfilled by label.
- **AUD-003** — Assessment and vacancy lists expose pagination and can reach
  records beyond the first page.
- **AUD-004** — Fit/gap renders the required level from `expected_level`.
- **AUD-005** — Fit/gap comparisons include `is_override`.
- **AUD-006** — Deleting an assessment with sessions is refused with `422`.
- **AUD-007** — An `error` session can be re-ended with a manual reason.
- **AUD-008** — Self-service signup exists at `/signup` and `POST /api/v1/signup`.
  Signup always creates a non-privileged `user`; a caller cannot request `admin`.
- **AUD-009** — Fit/gap is rejected for a vacancy with zero expected skills.
- **AUD-010** — Export rejects an unknown vacancy with `404`.
- **AUD-011** — Vacancy forms show the selected taxonomy anchor and the full
  L1–L5 anchor list.

### Delivery and quality-system changes

- Unknown API routes return JSON `404` instead of an environment-specific HTML
  error page.
- Vacancy edits invalidate and regenerate existing fit/gap reports so a stale
  report cannot be served as current.
- The Playwright regression net runs against a real API, database, Redis, and
  Sidekiq worker in CI.
- A tag-triggered **Release gate** workflow runs the same quality gates as pull
  requests and publishes a `RELEASABLE` / `BLOCKED` summary tied to the tag.
- The pull-request gate checks linked inputs, acceptance criteria, design plan,
  Definition of Done, and that a source change includes a test change.

## Verification

- Full Playwright regression net: **171 passed**.
- Web production build: **passed**.
- API autoload check: **passed**.
- Documentation/test traceability check: **passed**.

## Known release blockers

This tag is intentionally blocked. The audit findings are fixed, but the
broader risk register still lists open P1 findings:

| Risk | Summary |
|---|---|
| R-04 | Default invite URL points at the API instead of the web app. |
| R-05 | The API accepts an assessment with zero skills. |
| R-06 | Time-limit expiry is recorded as `manual_candidate`, not `time_ceiling`. |
| R-07 | No single-connection enforcement per invite token. |
| R-09 | A portfolio can be marked complete while missing configured skills. |
| R-11 | Candidate end request can race the WebSocket disconnect. |
| R-41 | Duplicate skill labels break session start and collapse fit/gap rows. |

None of these has a signed risk acceptance. Do not deploy this tag to
production until each is fixed or explicitly accepted with a named owner.

## Upgrade notes

This release includes a database migration:

- `20261206000000_backfill_taxonomy_skill_ids.rb` backfills taxonomy `skill_id`
  for legacy non-custom assessment and vacancy skills by unique label match.

Run migrations before starting the API.
