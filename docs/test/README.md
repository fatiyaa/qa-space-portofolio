# Functional test cases

This directory contains the functional test case documentation for the AI Interview Platform. The cases are derived from the modular functional requirements in [`docs/spec/functional/`](../spec/functional/) and are intended to be executed as manual tests or used as the specification for future automated tests.

## Scope and sources

| Source | Role in this test set |
|---|---|
| [`docs/spec/functional/`](../spec/functional/) | Primary source: requirement IDs, documented behaviour, and documented gaps. Every requirement is mapped to at least one test case. |
| [`docs/spec/api-contracts.md`](../spec/api-contracts.md) | Exact paths, response shapes, status codes, WebSocket messages, pagination, and filenames. |
| [`docs/spec/error-handling.md`](../spec/error-handling.md) | Exact error bodies and the documented failure matrix. |
| [`docs/spec/business-rules.md`](../spec/business-rules.md) | Rules used to state expected results (e.g. delete restrictions, level ranges, delta formula). |
| [`docs/spec/state-machines.md`](../spec/state-machines.md) | Valid session, portfolio, coverage, and fit/gap transitions. |
| [`docs/spec/test-foundation.md`](../spec/test-foundation.md) | Test levels, environment, test data, and recommended acceptance-criteria style. |

The test set does not modify source code or requirement documents. All files are contained in `docs/test/`.

## Test files

| File | Module | Requirement range | Test cases |
|---|---|---|---:|
| [`AUTH-authentication-and-tenancy.md`](AUTH-authentication-and-tenancy.md) | Authentication and tenancy | AUTH-01 – AUTH-13 | 25 |
| [`ASMT-assessment-management.md`](ASMT-assessment-management.md) | Assessment management | ASMT-01 – ASMT-20 | 33 |
| [`COV-coverage-tracking.md`](COV-coverage-tracking.md) | Coverage tracking | COV-01 – COV-24 | 31 |
| [`END-session-termination.md`](END-session-termination.md) | Session termination | END-01 – END-15 | 19 |
| [`EXP-export.md`](EXP-export.md) | Export | EXP-01 – EXP-08 | 10 |
| [`FIT-fit-gap-analysis.md`](FIT-fit-gap-analysis.md) | Fit/gap analysis | FIT-01 – FIT-17 | 24 |
| [`INV-invitation-and-session-lifecycle.md`](INV-invitation-and-session-lifecycle.md) | Invitation and session lifecycle | INV-01 – INV-12 | 16 |
| [`IV-live-interview.md`](IV-live-interview.md) | Live interview, audio, and transcript | IV-01 – IV-30 | 36 |
| [`MON-live-monitoring.md`](MON-live-monitoring.md) | Live monitoring | MON-01 – MON-11 | 13 |
| [`OPS-operational-endpoints.md`](OPS-operational-endpoints.md) | Operational endpoints | OPS-01 – OPS-12 | 15 |
| [`PORT-portfolio-generation-and-review.md`](PORT-portfolio-generation-and-review.md) | Portfolio generation and review | PORT-01 – PORT-19 | 25 |
| [`PRE-candidate-preflight.md`](PRE-candidate-preflight.md) | Candidate preflight / hardware check | PRE-01 – PRE-11 | 16 |
| [`TAX-skill-taxonomy.md`](TAX-skill-taxonomy.md) | Skill taxonomy | TAX-01 – TAX-06 | 9 |
| [`VAC-vacancy-management.md`](VAC-vacancy-management.md) | Vacancy management | VAC-01 - VAC-09 | 15 |
| [`TRACEABILITY.md`](TRACEABILITY.md) | Requirement-to-test matrix and gap register | All 207 requirements | 287 |

## Test case format

Each module file contains one test case table with one row per case. Steps inside a row are numbered and separated with `<br>`.

| Column | Content |
|---|---|
| ID | Unique test case identifier, `TC-<MODULE>-<NNN>`. |
| Requirement | One or more functional requirement IDs from `docs/spec/functional/`. |
| Title | Concise description of what is tested. |
| Priority | P0, P1, P2, or P3. |
| Test Type | Positive, Negative, Boundary, Contract, Integration, Security, UI, E2E, Resilience, or Other. |
| Preconditions | Required data, state, accounts, and environment. |
| Test Data | Concrete inputs where applicable. |
| Steps | Numbered, sequential, reproducible actions. |
| Expected Result | Documented observable outcome and persisted state. |
| Verdict | Empty until executed; set to ✅ Passed or ❌ Failed. |
| Notes | What happened during execution, mainly the reason for a failure. Existing requirement caveats are retained. |

## Priority definitions

| Priority | Meaning |
|---|---|
| P0 Blocker | The tested objective cannot be achieved, or the main function is broken with no workaround. Must pass before release. |
| P1 Major | The feature looks functional but data or logic is wrong underneath, or the objective is reachable only with a manual workaround. Any data-integrity issue is at least P1. |
| P2 Minor | Works and the data is correct, but there is a limited, non-blocking issue. |
| P3 Cosmetic | Purely visual or copy; no function or data impact. |

## Test type definitions

| Type | Use |
|---|---|
| Positive | Valid input produces the documented success path. |
| Negative | Invalid input, missing auth, forbidden action, or failure path is rejected/reported. |
| Boundary | Exact threshold, limit, cap, or state transition point. |
| Contract | Request/response shape, field names, status codes, WebSocket messages, filenames. |
| Integration | Persistence, associations, workers, Redis, and cross-component effects. |
| Security | Authentication, authorization, tenant isolation, injection, or data exposure. |
| UI | Web behaviour visible to the assessor or candidate. |
| E2E | Full journey across web, API, WebSocket, and background jobs. |
| Resilience | Disconnects, retries, timeouts, duplicates, and recovery. |
| Other | Static/manifest checks or cases where the requirement is ambiguous and pass/fail cannot yet be assigned. |

## Baseline environment

- API on `http://localhost:3001`; base path `/api/v1`.
- Web on `http://localhost:5173`.
- PostgreSQL with the application schema; Redis for Sidekiq and pub/sub.
- `SECRET_KEY_BASE` shared between the token issuer and API.
- `ALLOWED_ORIGINS` set to the web origin.
- `APP_BASE_URL` set to the web origin, so invite links resolve to `/interview/:token`.
- `TOKEN_EXPIRATION_TIME` unset unless a case explicitly overrides it.
- Gemini key or a deterministic Gemini stub. Cases that depend on AI output require the stub; the documented services accept an injectable client at the HTTP/ENV boundary.
- Browser with microphone permission and AudioWorklet support for capture cases.

## Baseline test data

| Item | Value |
|---|---|
| Organizations | `acme` (scheme `acme`) and `globex` (scheme `globex`) |
| Admin user | `admin@example.com` / `admin123`, role `admin` |
| Non-admin user | `candidate@acme.test` / `Password123!`, role `candidate` |
| Second assessor | `assessor2@acme.test` for authorization cases |
| Taxonomy | Seeded 22-skill taxonomy, including `SK-ENG-001` |
| Assessment | `Senior Frontend Engineer`, 45-minute limit, 2–3 skills with anchors, language `en` |
| Short assessment | 10-minute limit for time-based tests |
| Vacancy | One vacancy with 2 expected skills; one empty vacancy for negative tests |
| Session | One pending, one active, one ended session under the assessment |
| Portfolio | One complete portfolio with an override; one failed portfolio |
| Fit/gap | One existing report; one absent report; one empty-vacancy report attempt |

Create fresh fixtures per test where the case mutates state. For rate-limit cases, reset the throttle cache or use a unique source IP.

## Execution conventions

1. Use an assessor JWT for all endpoints listed as "Assessor" in the API contract. Use the invite token only for candidate endpoints and the audio WebSocket.
2. Send JSON with `Content-Type: application/json`; set `Authorization: Bearer <jwt>` on protected requests.
3. Run background jobs inline or drain the Sidekiq queue before asserting persisted results, unless the case explicitly tests asynchronous timing.
4. For Redis/WebSocket cases, capture messages on `coverage:<session_id>` and on the monitor socket.
5. For timing cases, use the documented constants exactly: 120-second browser grace, 1/2/4-second Gemini backoff, ~510 s + 0–29 s proactive reconnect, 30-second inactivity watchdog, 60-second reconnect warning, 20-second wrap-up silence, 15-second closing-phrase fallback, 30-second prepare-to-end poll.
6. Record actual results separately from this specification. Do not edit requirement documents to make a test pass.

## Gap and ambiguity policy

The requirement documents intentionally record behaviour that is broken, missing, partially implemented, risky, or ambiguous. This test set treats those requirements as follows:

- The test asserts the **documented target behaviour** from the requirement, not the current bug.
- The case carries a **Notes** entry stating the documented status and that it is expected to fail until fixed.
- Where the requirement lacks enough detail to define a pass condition (for example, an undefined error body or an undefined default), the case records the ambiguity and asks the tester to capture actual behaviour rather than assume a rule.

`TRACEABILITY.md` lists every such requirement with its status and test handling. No business rule was invented to fill a gap.

## Out of scope

These cases cover functional behaviour. Performance, load, capacity, browser matrix, and full penetration testing are only covered where a functional requirement explicitly states them. Non-functional targets remain in [`docs/spec/non-functional.md`](../spec/non-functional.md).
