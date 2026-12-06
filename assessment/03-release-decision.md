# Release decision — v1.0.0

## Decision

**BLOCKED. Do not ship v1.0.0 to production.**

The automated quality gates pass, and all 11 findings in
`assessment/01-audit.md` are fixed and covered by the Playwright regression
net. The release is still blocked because the broader risk register has seven
open P1 findings with no signed risk acceptance. A green test suite does not
make those risks disappear.

## Release identity

- Tag: `v1.0.0`
- Branch: `fix/audit-findings-001-011`
- Release notes: [`RELEASE_NOTES.md`](../RELEASE_NOTES.md)
- Machine-readable gate input: [`release-gate.json`](release-gate.json)
- CI gate: **Release gate** workflow, triggered by the tag, which calls the
  same quality workflow used by pull requests.

## What the gate checked

1. **Pull-request quality gate** — required sections, linked input, at least
   two acceptance criteria, a design plan, Definition of Done, and a test
   change for source changes.
2. **Documentation traceability** — `docs/test/` test IDs and the Playwright
   suite stay in sync.
3. **Web production build** — TypeScript compile and Vite production build.
4. **Full Playwright regression net** — real API, PostgreSQL, Redis, Sidekiq,
   seeded data, browser UI, and API contracts. The 13 previously failed audit
   tests are included.
5. **Release status job** — reads `assessment/release-gate.json` and fails
   with a clear `BLOCKED` summary when the decision is not `releasable` or an
   open P0/P1 remains.

The release status is tied to the tag through the tag-triggered workflow run.
The run summary states `RELEASABLE` or `BLOCKED`; it is not a log-only signal.

## What the gate found

### Passing evidence

- Full Playwright suite: **171 passed**, including all 13 audit failures.
- Web production build: **passed**.
- Documentation/test traceability: **passed**.
- Pull-request quality gate: **passed**.
- Latest pre-tag quality run: `47608979722` (all four jobs passed).
- P0 `AUD-001` cross-tenant portfolio export: fixed and covered for export,
  fitgap, regenerate, and show routes.
- P1 audit findings `AUD-002` through `AUD-011`: fixed and covered.
- Release-prep security fix: self-service signup can no longer mint an admin
  token by sending `role=admin`.

### Open P1 findings that block the release

From `docs/spec/risk-register.md`:

| Risk | Why it blocks |
|---|---|
| R-04 | The default invite URL points at the API, so the primary candidate journey can fail on a fresh deployment. |
| R-05 | The API accepts an assessment with zero skills, which prevents reliable auto-end and produces an invalid interview. |
| R-06 | Time-limit expiry is stored as `manual_candidate`, corrupting end-reason analytics. |
| R-07 | No single-connection enforcement per invite token; two devices can run the same interview. |
| R-09 | A portfolio can be marked complete while missing configured skills, making downstream fit/gap results untrustworthy. |
| R-11 | Candidate end can race the WebSocket disconnect, leaving the backend to mark the session as `error`. |
| R-41 | Duplicate skill labels can block session start and silently collapse vacancy fit/gap rows. |

These are product/data-integrity risks, not test flakiness. None has an
accepted-risk record.

## Risk ownership

No risk acceptance is signed for this release. If the release were forced,
the accountable owner would be **fatiyaa (platform maintainer)**. The same
owner is responsible for closing or formally accepting each P1 before a new
tag.

## Recommendation

Block `v1.0.0`. Keep the tag as the audited release candidate and a CI
reference, but do not deploy it.

## Exit criteria for the next release

1. Fix or explicitly risk-accept R-04, R-05, R-06, R-07, R-09, R-11, and R-41.
2. For any accepted risk, record the owner, mitigation, and review date in
   `assessment/release-gate.json`.
3. Set `decision` to `releasable`, close the blockers, and create a new tag.
4. Require the tag-triggered Release gate to finish `RELEASABLE` before deploy.
5. Broaden the gate if new risks are discovered; do not weaken existing tests.
