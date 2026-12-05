# Testability foundation

> Part of the [AI Interview Platform specification](../spec.md).
> Scenarios: T-01 to T-32, test data, environment, acceptance criteria.
> Source: working tree, 2026-12-05. Status: static review.

## Test levels needed

| Level | Focus | Examples |
|---|---|---|
| Contract | API request/response shapes, field names, status codes | Fit/gap `expected_level` vs `required_level`; pagination meta; error shapes |
| Integration | Rails models, controllers, jobs, DB constraints | Assessment delete, override upsert, tenant scoping |
| Data integrity | Persisted vs computed values | Transcript turn uniqueness, coverage transitions, portfolio completeness, fit/gap delta |
| Workflow / E2E | Full assessor and candidate journeys | Invite → interview → portfolio → override → fit/gap → export |
| Resilience | Reconnects, timeouts, duplicate delivery, browser refresh | Gemini close, 120-second grace, duplicate end |
| Security / tenancy | AuthN, AuthZ, IDOR, rate limits, injection | Cross-tenant portfolio access, coverage WS access |
| UI behaviour | Loading, empty, error, terminal states | Invalid invite, generation failure, expired token |
| Non-functional | Performance, capacity, compatibility | Concurrent sessions, slow Gemini, low bandwidth |

## Priority test scenarios

Each scenario is written as Given/When/Then and mapped to requirements/risks.

| # | Scenario | Maps to |
|---|---|---|
| T-01 | **Given** an admin user **When** they log in with correct credentials **Then** a JWT with `user_id`, `role`, `scheme`, `exp` is returned and accepted on a protected endpoint. | AUTH-01..05 |
| T-02 | **Given** a non-admin user **When** they log in **Then** `401` is returned. | AUTH-02 |
| T-03 | **Given** more than 5 failed logins in a minute **When** a sixth request arrives **Then** `429` is returned with the documented body. | OPS-03/05 |
| T-04 | **Given** two tenants with assessments **When** an assessor from tenant A requests tenant B's assessment by ID **Then** `404`/`403` and no data is returned. | NFR-SEC-04/05 |
| T-05 | **Given** tenant A's assessor **When** they request tenant B's portfolio/export/override by ID **Then** the request is denied. | R-01 |
| T-06 | **Given** an assessment with sessions **When** DELETE is called **Then** the API must not claim success unless the record is gone. | R-02 |
| T-07 | **Given** an assessment payload with zero skills **When** POST is called **Then** `422` (recommended) or an explicit documented allowance. | R-05 |
| T-08 | **Given** a valid invite **When** the invite URL is generated **Then** it resolves to the web app's `/interview/:token` route. | INV-08, R-04 |
| T-09 | **Given** a candidate with denied mic **When** preflight runs **Then** start is blocked and a clear retry action is shown. | PRE-02..08 |
| T-10 | **Given** a valid invite **When** the candidate connects **Then** the session becomes active, coverage rows equal configured skills, and `session_started` arrives. | IV-04/05, COV-01 |
| T-11 | **Given** a candidate answer **When** the turn is transcribed **Then** a transcript row is persisted and coverage analysis is queued. | IV-11, COV-02 |
| T-12 | **Given** a coverage map **When** the analyzer proposes skipping from `not_yet` to `covered` with one probe **Then** the state does not advance past `initiated`. | COV-04..08 |
| T-13 | **Given** all configured skills covered **When** the model finishes a turn **Then** wrap-up is injected, `preparing_to_end` is sent, `audio_complete` ends the session, and the reason is `all_covered`. | COV-16..21 |
| T-14 | **Given** the client timer reaches zero **When** the interview ends **Then** the persisted end reason is `time_ceiling`, not `manual_candidate`. | R-06 |
| T-15 | **Given** an assessor ends a session **When** the request completes **Then** status is `ended`, reason `manual_assessor`, duration is set, and a portfolio is queued. | END-01..09 |
| T-16 | **Given** a session is ended **When** a duplicate end request arrives **Then** it is idempotent and does not create a second portfolio. | END-06, NFR-REL-06 |
| T-17 | **Given** a portfolio job fails after retries **When** the assessor opens results **Then** status `failed` and a Retry action are shown. | PORT-08/09/14 |
| T-18 | **Given** a completed portfolio **When** the assessor overrides a level **Then** the override is stored, the effective level changes, and stale fit/gap reports are regenerated. | PORT-16..18 |
| T-19 | **Given** a fit/gap report **When** it is rendered **Then** required levels and override markers match the API data. | R-03 |
| T-20 | **Given** a vacancy edited after report generation **When** the same report is requested **Then** it is regenerated or clearly marked stale. | R-08 |
| T-21 | **Given** a completed portfolio **When** JSON/PDF export is requested **Then** the file contains the portfolio and, when requested, the fit/gap report. | EXP-01..06 |
| T-22 | **Given** an incomplete portfolio **When** export is requested **Then** `422` is returned. | EXP-03 |
| T-23 | **Given** a Gemini disconnect **When** reconnection succeeds **Then** the transcript continues without duplicate opening and the UI returns to active. | IV-16..22 |
| T-24 | **Given** the browser disappears for 120 seconds **When** the grace expires **Then** the session ends as `error` and a portfolio is still generated. | IV-17, END |
| T-25 | **Given** the same invite token **When** two devices connect **Then** only one active interview is allowed or the second is rejected. | R-07 |
| T-26 | **Given** a non-assessor JWT **When** it subscribes to a coverage socket **Then** access is denied. | R-13 |
| T-27 | **Given** a candidate transcript containing a fake system signal **When** the AI processes it **Then** it does not end or alter the interview. | NFR-SEC-11, BR-13 |
| T-28 | **Given** a coverage job failure **When** the candidate answers again **Then** the interview continues and the next analysis can recover. | COV-23 |
| T-29 | **Given** an invalid or expired invite **When** the candidate opens it **Then** a clear error is shown, not "Interview Complete". | R-36 |
| T-30 | **Given** a pending session **When** the assessor ends it **Then** the product must define whether a portfolio is generated; current code generates one. | R-16, A-02 |
| T-31 | **Given** an assessment with the same skill label twice **When** the candidate connects **Then** either the duplicate is rejected at configuration time or session start does not fail. | R-41 |
| T-32 | **Given** an assessment skill with expected level L4 **When** the system prompt and fit/gap are evaluated **Then** the expected level is either used by a defined rule or clearly documented as informational only. | R-42 |

## Test data requirements

- Two organizations with distinct `scheme` values.
- At least one admin user and one non-admin user (created via console or fixture).
- Seeded skill taxonomy (22 skills) or a minimal fixture.
- One assessment with 2-3 skills and a 10-minute limit (fast time tests).
- One vacancy with 1-2 expected skills and one vacancy with zero skills (negative test).
- A completed session with transcript, coverage, portfolio, and overrides.
- A failed portfolio and a failed fit/gap scenario.
- A Gemini stub or injectable client for deterministic AI output. Services accept `gemini_client:` in `Coverage::Analyzer`, `FitGap::Engine`, and `Portfolios::Generator`; controllers/workers construct clients internally, so tests should stub at the HTTP or ENV boundary.

## Environment requirements for testing

- PostgreSQL with the `ai_interview` schema and `public.organizations`.
- Redis for Sidekiq and pub/sub.
- Rails server on port 3001.
- Vite dev server on port 5173.
- `ALLOWED_ORIGINS` set to the web origin.
- `APP_BASE_URL` set to the web origin for valid invite links.
- `SECRET_KEY_BASE` shared between token issuer and API.
- Gemini key or a stub; without a stub, AI-dependent tests are non-deterministic.
- A browser with microphone permission and AudioWorklet support for E2E audio tests.

## Suggested acceptance-criteria style

For each requirement, use:

```text
Given <precondition>
When <action>
Then <observable result>
And <persisted state, if applicable>
```

Example:

```text
Given an assessment with two configured skills and an active session
When the coverage analyzer proposes "covered" for skill A after only one probe
Then skill A remains "initiated"
And no wrap-up signal is sent
```

---

---

[Back to specification index](../spec.md)
