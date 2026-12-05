# Traceability matrix

> Generated from the test cases in `docs/test/` and the requirement tables in `docs/spec/functional/`.
> Every functional requirement in `AUTH-01` to `VAC-09` maps to at least one test case.

## Coverage summary

| Module | Requirement source | Requirements | Test cases in module file |
|---|---|---:|---:|
| AUTH - Authentication and tenancy | [AUTH-authentication-and-tenancy.md](../spec/functional/AUTH-authentication-and-tenancy.md) | 13 | 25 |
| ASMT - Assessment management | [ASMT-assessment-management.md](../spec/functional/ASMT-assessment-management.md) | 20 | 33 |
| COV - Coverage tracking | [COV-coverage-tracking.md](../spec/functional/COV-coverage-tracking.md) | 24 | 31 |
| END - Session termination | [END-session-termination.md](../spec/functional/END-session-termination.md) | 15 | 19 |
| EXP - Export | [EXP-export.md](../spec/functional/EXP-export.md) | 8 | 10 |
| FIT - Fit/gap analysis | [FIT-fit-gap-analysis.md](../spec/functional/FIT-fit-gap-analysis.md) | 17 | 24 |
| INV - Invitation and session lifecycle | [INV-invitation-and-session-lifecycle.md](../spec/functional/INV-invitation-and-session-lifecycle.md) | 12 | 16 |
| IV - Live interview, audio, transcript | [IV-live-interview.md](../spec/functional/IV-live-interview.md) | 30 | 36 |
| MON - Live monitoring | [MON-live-monitoring.md](../spec/functional/MON-live-monitoring.md) | 11 | 13 |
| OPS - Operational endpoints | [OPS-operational-endpoints.md](../spec/functional/OPS-operational-endpoints.md) | 12 | 15 |
| PORT - Portfolio generation and review | [PORT-portfolio-generation-and-review.md](../spec/functional/PORT-portfolio-generation-and-review.md) | 19 | 25 |
| PRE - Candidate preflight | [PRE-candidate-preflight.md](../spec/functional/PRE-candidate-preflight.md) | 11 | 16 |
| TAX - Skill taxonomy | [TAX-skill-taxonomy.md](../spec/functional/TAX-skill-taxonomy.md) | 6 | 9 |
| VAC - Vacancy management | [VAC-vacancy-management.md](../spec/functional/VAC-vacancy-management.md) | 9 | 15 |
| **Total** |  | **207** | **287** |

## Requirement-to-test matrix

The **Status** column is copied from the source requirement document. Non-implemented, broken, missing, partial, risky, or ambiguous requirements are explained in the Notes column; their tests assert the documented target behaviour and are expected to fail until the gap is fixed (or, for ambiguities, must be resolved before pass/fail is assigned).

### AUTH - Authentication and tenancy

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| AUTH-01 | A user can log in with email and password at `POST /api/v1/auth/login`. Email comparison is case-insensitive. | TC-AUTH-001, TC-AUTH-002, TC-AUTH-003 | Implemented, unverified | - |
| AUTH-02 | Login returns `401` for unknown email, wrong password, or a non-admin user. | TC-AUTH-003, TC-AUTH-004, TC-AUTH-005 | Implemented | - |
| AUTH-03 | Login returns `{ token, user: { id, email, role } }`; the token is an HS256 JWT containing `user_id`, `role`, `scheme`, and `exp`. | TC-AUTH-006 | Implemented | - |
| AUTH-04 | Token lifetime defaults to 3 days, overridable by `TOKEN_EXPIRATION_TIME`; JWT is signed with `SECRET_KEY_BASE`. | TC-AUTH-007, TC-AUTH-008 | Implemented | - |
| AUTH-05 | Protected REST endpoints require `Authorization: Bearer <token>`. Missing/invalid tokens return `401`; insufficient role returns `403`. | TC-AUTH-009, TC-AUTH-010, TC-AUTH-011, TC-AUTH-012, TC-MON-004 | Implemented | - |
| AUTH-06 | Tenant is resolved in this order: JWT `scheme`, `X-Tenant-Scheme` header, referer host. | TC-AUTH-013, TC-AUTH-014, TC-AUTH-015 | Implemented | - |
| AUTH-07 | If no tenant resolves, protected endpoints return `403` with `Tenant not found...`. | TC-AUTH-016 | Implemented | - |
| AUTH-08 | Models including `TenantScoped` automatically filter and assign by `Current.tenant_id`. | TC-AUTH-017, TC-AUTH-018 | Implemented | - |
| AUTH-09 | The web stores the token in `localStorage` under `auth_token`, attaches it to every request, and clears it on `401/403` before redirecting to `/login`. | TC-AUTH-019, TC-AUTH-020 | Implemented | - |
| AUTH-10 | Logout clears the stored token and navigates to `/login`. | TC-AUTH-021 | Implemented | - |
| AUTH-11 | Self-service signup exists in the web UI. | TC-AUTH-022 | Broken: no route in `App.tsx`; no API endpoint | Broken: no web route and no API endpoint. Test expected to fail. |
| AUTH-12 | Assessor identity is trusted from JWT claims without a database lookup. | TC-AUTH-023 | Implemented by design; risk noted | Implemented by design; documented security risk. |
| AUTH-13 | Login may choose the tenant via `X-Tenant-Scheme`; otherwise the API picks the first organization row. | TC-AUTH-024, TC-AUTH-025 | Implemented; risk noted | Implemented; "first organization" ordering undefined. |

### ASMT - Assessment management

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| ASMT-01 | `GET /api/v1/assessments` lists assessments, newest first, with pagination and a `latest_session` summary. | TC-ASMT-001, TC-ASMT-002, TC-ASMT-003, TC-ASMT-032 | Implemented | - |
| ASMT-02 | `GET /api/v1/assessments/:id` returns the assessment plus ordered skills and all L1-L5 anchors. | TC-ASMT-004 | Implemented | - |
| ASMT-03 | `POST /api/v1/assessments` creates an assessment and nested skills, sets `created_by`, and enqueues system-prompt generation. | TC-ASMT-005, TC-ASMT-006, TC-ASMT-033 | Implemented | - |
| ASMT-04 | `PUT /api/v1/assessments/:id` updates fields and nested skills and re-enqueues system-prompt generation. | TC-ASMT-007 | Implemented | - |
| ASMT-05 | `DELETE /api/v1/assessments/:id` deletes the assessment and returns `{ message: "Assessment deleted" }`. | TC-ASMT-008, TC-ASMT-009 | Broken when sessions exist; see R-02 | Broken when sessions exist; BR-21 forbids deletion. Test asserts no false success. |
| ASMT-06 | Assessment name is required. | TC-ASMT-010 | Implemented | - |
| ASMT-07 | Time limit must be one of 10, 30, 45, 60, or 90 minutes. | TC-ASMT-011, TC-ASMT-012 | Implemented | - |
| ASMT-08 | Language must be `en` or `id`, or nil; database default is `en`; API serializes nil as `en`. | TC-ASMT-013, TC-ASMT-014, TC-ASMT-015 | Implemented | - |
| ASMT-09 | Every assessment skill requires a label and all five anchors; display order and expected level are validated. | TC-ASMT-016, TC-ASMT-017, TC-ASMT-018, TC-ASMT-033 | Implemented | - |
| ASMT-10 | Nested skills can be added, removed, and reordered; removed skills use `_destroy`. | TC-ASMT-019, TC-ASMT-020 | Implemented | - |
| ASMT-11 | The UI requires at least one skill before create/update. | TC-ASMT-021 | Implemented in web only | - |
| ASMT-12 | The API accepts an assessment with zero skills. | TC-ASMT-022 | Missing validation; see R-05 | Missing validation; API accepts zero skills (R-05). Test records current behaviour. |
| ASMT-13 | The UI can add a taxonomy skill or a fully custom skill. Custom skills require name, `scope_include`, and L1-L5 anchors. | TC-ASMT-023, TC-ASMT-024 | Implemented | - |
| ASMT-14 | The UI lets the assessor set expected level L1-L5, defaulting to L3. | TC-ASMT-025 | Implemented | - |
| ASMT-15 | The edit UI preserves the assessment language. | TC-ASMT-026 | Missing: language is neither loaded into the form nor sent on update | Missing: edit UI does not load/send language. Test expected to fail. |
| ASMT-16 | `SystemPromptCompiler` builds the interview prompt from intro, agenda, rules, coverage guidance, pacing, tone, and opening sections. | TC-ASMT-027 | Implemented | - |
| ASMT-17 | The prompt instructs the model to conduct the interview in English or Bahasa Indonesia, never to switch language, and never to close without a valid `wrap_up` signal. | TC-ASMT-028 | Implemented | - |
| ASMT-18 | The prompt includes anti-injection rules and a secret signal token `SYS-TC-7x9k`. | TC-ASMT-029 | Implemented | - |
| ASMT-19 | Prompt generation is asynchronous and retried up to 3 times. | TC-ASMT-030 | Implemented | - |
| ASMT-20 | If the prompt is missing at WebSocket connect, the API regenerates it synchronously before starting Gemini. | TC-ASMT-031 | Implemented | - |

### COV - Coverage tracking

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| COV-01 | Coverage rows are created from configured assessment skills with state `not_yet`, probe count 0. | TC-COV-001 | Implemented | - |
| COV-02 | After each candidate turn, a Sidekiq job analyzes the last 6 transcript turns with Gemini Flash. | TC-COV-002 | Implemented | - |
| COV-03 | Coverage states are `not_yet`, `initiated`, `partial`, `covered`. | TC-COV-003 | Implemented | - |
| COV-04 | Transitions are forward-only: `not_yet → initiated → partial → covered`. | TC-COV-004 | Implemented | - |
| COV-05 | A skill cannot advance to `partial` or `covered` with fewer than 2 probes. | TC-COV-006, TC-COV-007 | Implemented | - |
| COV-06 | A covered skill is frozen and cannot be updated again. | TC-COV-005 | Implemented | - |
| COV-07 | Probe count increases by at most 1 per analysis run, to counter the sliding window double-counting. | TC-COV-008 | Implemented | - |
| COV-08 | If the model proposes a multi-step jump, the engine advances one valid step at a time. | TC-COV-009 | Implemented | - |
| COV-09 | Any skill mentioned outside the configured list is stored as a discovered skill with state `initiated`, probe count 1. | TC-COV-010 | Implemented | - |
| COV-10 | Discovered skills are capped at 10. | TC-COV-011 | Implemented | - |
| COV-11 | A partial skill outside the analyzer's context window with at least 4 probes is auto-advanced to `covered`. | TC-COV-012, TC-COV-013 | Implemented | - |
| COV-12 | The current coverage map is injected into Gemini as hidden `[COVERAGE_MAP]...[/COVERAGE_MAP]` text before the AI's next turn. | TC-COV-014 | Implemented | - |
| COV-13 | The injection contains skills, discovered skills, remaining time, remaining skill count, average minutes per skill, pacing bucket, and next priority. | TC-COV-015, TC-COV-030 | Implemented | - |
| COV-14 | Pacing buckets are `ahead` (≥5 min/skill), `on_track` (≥3), `behind` (≥1.5), `critical` (<1.5). | TC-COV-016, TC-COV-017, TC-COV-018, TC-COV-019 | Implemented | - |
| COV-15 | Priority is `not_yet > initiated > partial > covered`. | TC-COV-020 | Implemented | - |
| COV-16 | The interview may auto-end only when every configured skill is covered and no discovered skill is `initiated`. | TC-COV-021, TC-COV-022 | Implemented | - |
| COV-17 | When all skills are covered, the API marks coverage pending and injects a wrap-up signal at a turn-safe point. | TC-COV-023 | Implemented | - |
| COV-18 | If the AI ended with a question, the wrap-up waits for the candidate's response, with a 20-second silence fallback. | TC-COV-024 | Implemented | - |
| COV-19 | If the AI naturally closed, the API finalizes immediately. | TC-COV-025 | Implemented | - |
| COV-20 | Closing phrases in English and Indonesian are detected as a safety net, with a 15-second fallback finalizer. | TC-COV-026 | Implemented | - |
| COV-21 | After `preparing_to_end`, the API polls up to 30 seconds for the session to end, then ends it directly. | TC-COV-027 | Implemented | - |
| COV-22 | Coverage updates are published on Redis channel `coverage:<session_id>` for the assessor monitor. | TC-COV-028 | Implemented | - |
| COV-23 | Coverage analysis failure is non-critical: it logs and the interview continues with the previous map. | TC-COV-029 | Implemented | - |
| COV-24 | Coverage state changes are auditable. | TC-COV-031 | Partial: no history table | Partial: no history table, only last_signal/timestamps. Full audit not verifiable. |

### END - Session termination

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| END-01 | An assessor can end a session via `POST /api/v1/sessions/:id/end_session` with an optional reason. | TC-END-001, TC-END-002, TC-END-018 | Implemented | - |
| END-02 | The default assessor end reason is `manual_assessor`. | TC-END-002 | Implemented | - |
| END-03 | Ending an already-ended session returns `422` with `Session is already ended`. | TC-END-003 | Implemented | - |
| END-04 | Invalid end reasons return `422` with `Invalid end reason`. | TC-END-004 | Implemented | - |
| END-05 | Valid end reasons are `manual_candidate`, `manual_assessor`, `all_covered`, `time_ceiling`, `error`. | TC-END-005 | Implemented | - |
| END-06 | A candidate can end via WebSocket message `{ "type": "end_session" }`, recorded as `manual_candidate`. | TC-END-006 | Implemented | - |
| END-07 | `POST /api/v1/sessions/:token/audio_complete` ends an active session as `all_covered`, is idempotent, and returns `ended: true`. | TC-END-007, TC-END-008 | Implemented | - |
| END-08 | Ending sets status `ended`, end reason, `ended_at`, duration in seconds, and creates a portfolio if absent. | TC-END-009, TC-END-010 | Implemented | - |
| END-09 | Ending enqueues portfolio generation. | TC-END-011 | Implemented | - |
| END-10 | Ending publishes `session_status` to the coverage channel. | TC-END-012 | Implemented | - |
| END-11 | Re-ending an `error` session manually upgrades the reason to `manual_candidate` or `manual_assessor`. | TC-END-013, TC-END-014 | Implemented | - |
| END-12 | A `pending` session can be ended, producing a portfolio with no interview transcript. | TC-END-015 | Implemented; questionable | - |
| END-13 | The session status `failed` is used when an unrecoverable failure occurs. | TC-END-016 | Not implemented | Not implemented: failed never assigned. Test expected to fail; trigger unspecified. |
| END-14 | Ending from the candidate UI reliably reaches the server. | TC-END-017, TC-END-018 | Risk: message may be dropped; see R-11 | Risk: client may drop end message (R-11). Test checks delivery. |
| END-15 | The frontend timer records a `time_ceiling` end. | TC-END-019 | Broken: recorded as `manual_candidate`; see R-06 | Broken: timer end recorded as manual_candidate (R-06). Test expected to fail. |

### EXP - Export

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| EXP-01 | `GET /api/v1/portfolios/:id/export?format=` accepts `json` or `pdf` and exports a completed portfolio. | TC-EXP-001, TC-EXP-002, TC-EXP-004, TC-EXP-010 | Implemented | - |
| EXP-02 | Unsupported format returns `422 Format must be 'pdf' or 'json'`. | TC-EXP-003 | Implemented | - |
| EXP-03 | Incomplete portfolio returns `422 Portfolio is not ready for export`. | TC-EXP-005 | Implemented | - |
| EXP-04 | JSON export contains `exported_at`, the full portfolio, and optionally the fit/gap report for `vacancy_id`. | TC-EXP-006 | Implemented | - |
| EXP-05 | PDF export contains assessment name, session ID, duration, generated time, configured/discovered skill cards, effective level, AI level when overridden, confidence, evidence, assessor notes, and optional fit/gap table/narratives. | TC-EXP-007 | Implemented | - |
| EXP-06 | PDF export downloads as `portfolio-<id>.pdf`; JSON as `portfolio-<id>.json`. | TC-EXP-001, TC-EXP-002 | Implemented | - |
| EXP-07 | Export is limited to the assessor's tenant. | TC-EXP-008 | Missing: cross-tenant IDOR risk; see R-01 | Missing: export not tenant-scoped (R-01). Security test expected to fail. |
| EXP-08 | Export with a non-existent `vacancy_id` fails clearly. | TC-EXP-009 | Ambiguous: silently exports without a fit/gap section | Ambiguous: nonexistent vacancy silently omits fit/gap. Test records actual behaviour. |

### FIT - Fit/gap analysis

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| FIT-01 | An assessor can request fit/gap for a completed portfolio and a vacancy. | TC-FIT-001 | Implemented | - |
| FIT-02 | If a cached report exists, it is returned; otherwise a background job is queued and `202 generating` is returned. | TC-FIT-002, TC-FIT-003 | Implemented | - |
| FIT-03 | `POST /api/v1/portfolios/:id/regenerate_fitgap` deletes the old report and queues a new one. | TC-FIT-004 | Implemented | - |
| FIT-04 | `GET /api/v1/portfolios/:id/fitgap/:vacancy_id` returns an existing report or `404`. | TC-FIT-005, TC-FIT-006 | Implemented | - |
| FIT-05 | For each vacancy skill, compare the candidate's effective level (override if present, else AI) with the expected level. | TC-FIT-007, TC-FIT-008 | Implemented | - |
| FIT-06 | Results are `match` (delta 0), `exceed` (delta > 0), `gap` (delta < 0), or `not_assessed` (no portfolio skill). | TC-FIT-009, TC-FIT-010, TC-FIT-011 | Implemented | - |
| FIT-07 | The comparison includes `skill_label`, `skill_id`, `candidate_level`, `expected_level`, `result`, `delta`, and `confidence`. | TC-FIT-012 | Implemented | - |
| FIT-08 | The result includes a culture narrative and overall narrative generated by Gemini, with a deterministic fallback summary. | TC-FIT-013, TC-FIT-014 | Implemented | - |
| FIT-09 | The report is unique per `(portfolio, vacancy)` and is regenerated when an override changes. | TC-FIT-015, TC-FIT-016 | Implemented | - |
| FIT-10 | A fit/gap report cannot be generated for an incomplete portfolio. | TC-FIT-017 | Implemented | - |
| FIT-11 | A vacancy must have at least one expected skill for a report to succeed. | TC-FIT-018 | Missing: empty comparisons fail validation; see R-25 | Missing validation for empty vacancy (R-25). Error contract undefined. |
| FIT-12 | Editing a vacancy regenerates or invalidates existing reports. | TC-FIT-019, TC-VAC-011 | Not implemented; see R-08 | Not implemented: vacancy edit does not invalidate reports (R-08). |
| FIT-13 | The UI displays the required level in the comparison table. | TC-FIT-020 | Broken: API sends `expected_level`; column renders undefined | Broken UI: required_level is undefined (R-03). |
| FIT-14 | The UI marks skills whose candidate level came from a human override. | TC-FIT-021 | Broken: API never sends `is_override` | Broken UI: API never sends is_override. |
| FIT-15 | The UI displays a generating state and polls every 5 seconds. | TC-FIT-022 | Implemented | - |
| FIT-16 | The UI shows sum of matches/gaps/exceeds. | TC-FIT-023 | Implemented | - |
| FIT-17 | A fit/gap failure is surfaced to the user. | TC-FIT-024 | Missing: worker failure leaves the page polling; see R-23 | Missing: failure leaves the page polling (R-23). |

### INV - Invitation and session lifecycle

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| INV-01 | An assessor creates a session under an assessment with an optional candidate name and candidate ID. | TC-INV-001, TC-INV-002, TC-INV-016 | Implemented | - |
| INV-02 | A new session starts as `pending`, receives a 64-character random invite token, and returns an `invite_url`. | TC-INV-003 | Implemented | - |
| INV-03 | `GET /api/v1/assessments/:assessment_id/sessions` lists sessions newest first. | TC-INV-004 | Implemented | - |
| INV-04 | The invite page lists sessions, shows pending/live/completed/failed status, polls every 5 seconds while any session is not ended, and copies invite links. | TC-INV-005, TC-INV-006 | Implemented | - |
| INV-05 | The invite page links pending sessions to "copy link", live sessions to "Monitor", and ended non-error sessions to "Results". | TC-INV-007 | Implemented | - |
| INV-06 | The candidate-facing session info endpoint `GET /api/v1/sessions/:token/candidate` requires no JWT and returns session ID, role title, time limit, and status. | TC-INV-008, TC-INV-015 | Implemented | - |
| INV-07 | An invalid invite token returns `404`. | TC-INV-009, TC-PRE-016 | Implemented | - |
| INV-08 | Invite URL is `APP_BASE_URL + /interview/:token`. | TC-INV-010 | Implemented; default configuration is wrong for local web | - |
| INV-09 | Invite links expire only when the session ends; there is no separate expiry or revocation. | TC-INV-011 | Implemented by omission; ambiguity | Ambiguous: no link expiry or revocation exists. |
| INV-10 | Session status is `pending`, `active`, `ended`, or `failed`. | TC-INV-012 | Partially used: `failed` is never assigned | - |
| INV-11 | The UI can create only one session per invite click; there is no bulk or resend flow. | TC-INV-013 | Implemented | - |
| INV-12 | The UI blocks starting a second concurrent interview on the same invite token. | TC-INV-014 | Not implemented; see R-07 | Not implemented: concurrent interviews allowed (R-07). Rejection contract undefined. |

### IV - Live interview, audio, transcript

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| IV-01 | The candidate audio WebSocket is `WS /ws/sessions/:id/audio?token=<invite_token>`. | TC-IV-001 | Implemented | - |
| IV-02 | The WebSocket accepts an invite token, or a JWT Bearer token as a fallback. | TC-IV-002, TC-IV-003 | Implemented | - |
| IV-03 | The WebSocket rejects missing auth, unknown session, ended session, or session-ID mismatch with `auth_failed` and closes; the JWT path also rejects an unknown tenant. | TC-IV-004, TC-IV-005, TC-IV-006, TC-IV-007, TC-IV-008 | Implemented | - |
| IV-04 | On first connect, the session becomes `active`, `started_at` is set, and coverage rows are initialized from assessment skills. | TC-IV-009 | Implemented | - |
| IV-05 | Coverage initialization is idempotent and does not duplicate rows. | TC-IV-010 | Implemented | - |
| IV-06 | The browser captures 16 kHz mono PCM with echo cancellation and noise suppression, and skips sustained silent frames after ~50 ms. | TC-IV-011 | Implemented | - |
| IV-07 | The browser plays 24 kHz Int16 PCM chunks sequentially. | TC-IV-012 | Implemented | - |
| IV-08 | Mic input is suppressed while the AI speaks; it is reopened on `speaker_changed: candidate`. | TC-IV-013 | Implemented | - |
| IV-09 | Gemini receives audio as `realtimeInput.audio` with `audio/pcm;rate=16000`. | TC-IV-014 | Implemented | - |
| IV-10 | Gemini output audio is relayed to the browser and the first chunk of a turn sends `speaker_changed: ai`. | TC-IV-015 | Implemented | - |
| IV-11 | Candidate and AI transcript turns are persisted with monotonically increasing turn numbers; duplicates are ignored. | TC-IV-016, TC-IV-017 | Implemented | - |
| IV-12 | Transcript metadata/coverage JSON that leaks into output transcription is stripped before storage/display. | TC-IV-018 | Implemented | - |
| IV-13 | The browser shows the latest 10 transcript turns during the interview. | TC-IV-019 | Implemented | - |
| IV-14 | Raw audio is not persisted by the API; only transcript text and timing fields are stored. | TC-IV-020 | Implemented | - |
| IV-15 | Control messages include `session_started`, `transcription`, `speaker_changed`, `preparing_to_end`, `reconnecting`, `reconnected`, `session_ended`, and `error`. | TC-IV-021 | Implemented | - |
| IV-16 | If the browser disconnects, Gemini is kept alive for 120 seconds to allow refresh/reconnect. | TC-IV-022 | Implemented | - |
| IV-17 | If the browser does not return in 120 seconds, the session ends with reason `error`. | TC-IV-023 | Implemented | - |
| IV-18 | Unexpected Gemini close triggers up to 3 reconnects with 1, 2, and 4 second backoff, then ends with `error`. | TC-IV-024 | Implemented | - |
| IV-19 | Gemini GoAway triggers a transparent reconnect using the resumption token. | TC-IV-025 | Implemented | - |
| IV-20 | A proactive reconnect is scheduled around 510 seconds plus 0–29 seconds jitter, before Gemini's 10-minute limit. | TC-IV-026 | Implemented | - |
| IV-21 | Audio is buffered in a 60-second ring buffer for replay after reconnection. | TC-IV-027 | Not implemented: the class exists but is never instantiated or referenced by the WebSocket middleware | Not implemented: ring buffer never instantiated. |
| IV-22 | The frontend auto-reconnects its WebSocket up to 3 times with 1, 2, and 4 second delays. | TC-IV-028 | Implemented | - |
| IV-23 | The frontend timer ends the interview at the assessment time limit. | TC-END-019, TC-IV-029 | Implemented; end reason is wrong, see R-06 | - |
| IV-24 | The candidate can end the interview only after confirmation. | TC-IV-030 | Implemented | - |
| IV-25 | A disconnected session shows `Reconnecting...` and after 60 seconds shows a contact-the-interviewer warning. | TC-IV-031 | Implemented | - |
| IV-26 | A successful reconnect shows a prompt to say "check" or continue. | TC-IV-032 | Implemented | - |
| IV-27 | The API enforces the time ceiling server-side. | TC-IV-033 | Partially implemented: checks run on transcription events only, with a 60-second grace | Partial: ceiling checked on transcription events with 60s grace. |
| IV-28 | The API sends a 2-minute warning, 1-minute warning, then a wrap-up/ceiling signal. | TC-IV-034 | Implemented | - |
| IV-29 | Gaps in Gemini connection are covered by a silence pump that sends synthetic silent PCM to make VAD detect end-of-speech. | TC-IV-035 | Implemented | - |
| IV-30 | An inactivity watchdog reconnects if Gemini is silent for 30 seconds while silence pumping. | TC-IV-036 | Implemented | - |

### MON - Live monitoring

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| MON-01 | The assessor coverage WebSocket is `WS /ws/sessions/:id/coverage`. | TC-MON-001 | Implemented | - |
| MON-02 | Authentication is accepted from an `Authorization` header or an initial `{ type: "auth", token }` message. | TC-MON-002, TC-MON-003, TC-MON-004 | Implemented | - |
| MON-03 | On connect, the server pushes current configured/discovered coverage and session status. | TC-MON-005 | Implemented | - |
| MON-04 | The server subscribes to Redis `coverage:<session_id>` and forwards updates. | TC-MON-006 | Implemented | - |
| MON-05 | The monitor shows per-skill state, probe count, last signal, progress bar, and discovered skills. | TC-MON-007 | Implemented | - |
| MON-06 | The monitor polls the transcript every 3 seconds and shows the latest 10 turns. | TC-MON-008 | Implemented | - |
| MON-07 | The monitor shows elapsed time since session start and connection status. | TC-MON-009 | Implemented | - |
| MON-08 | The assessor can end the session from the monitor after confirmation, then navigates to the portfolio. | TC-MON-010 | Implemented | - |
| MON-09 | The monitor shows a session-ended banner and a link to the portfolio. | TC-MON-011 | Implemented | - |
| MON-10 | An ended session disables the end button and stops polling. | TC-MON-012 | Implemented | - |
| MON-11 | Monitoring is restricted to assessors who own or are authorized for that session. | TC-MON-013 | Missing role/ownership check; see R-13 | Missing: no role/ownership check (R-13). |

### OPS - Operational endpoints

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| OPS-01 | `GET /health` and `GET /api/v1/health` return `200 {status:"ok"}` without auth. | TC-OPS-001, TC-OPS-002 | Implemented | - |
| OPS-02 | `POST /api/v1/speed_test` accepts any payload, discards it, and returns received byte count. | TC-OPS-003 | Implemented | - |
| OPS-03 | Login is rate-limited to 5 requests/minute per IP. | TC-OPS-004 | Implemented | - |
| OPS-04 | Candidate endpoints are rate-limited to 30 requests/minute per IP. | TC-OPS-005 | Implemented | - |
| OPS-05 | Rate-limited responses return `429` with `{error: "Too many requests..."}`. | TC-OPS-006 | Implemented; shape differs from other errors | - |
| OPS-06 | CORS allows origins from `ALLOWED_ORIGINS`, all headers, and methods GET/POST/PUT/PATCH/DELETE/OPTIONS/HEAD. | TC-OPS-007, TC-OPS-008, TC-OPS-009 | Implemented | - |
| OPS-07 | The API is API-only and mounts tenant resolution middleware before routing. | TC-OPS-010 | Implemented | - |
| OPS-08 | WebSocket middlewares are mounted before tenant resolution. | TC-OPS-011 | Implemented | - |
| OPS-09 | Kubernetes defines startup/readiness/liveness probes against `/health`. | TC-OPS-012 | Implemented | - |
| OPS-10 | Kubernetes defines one API pod and one Sidekiq pod per node with anti-affinity. | TC-OPS-013 | Implemented | - |
| OPS-11 | Sidekiq readiness/liveness use a status file written on startup and removed on shutdown. | TC-OPS-014 | Implemented | - |
| OPS-12 | The web deployment sets CSP, HSTS, frame denial, nosniff, referrer policy, and microphone permission. | TC-OPS-015 | Implemented | - |

### PORT - Portfolio generation and review

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| PORT-01 | On session end, a portfolio record is created with status `pending`. | TC-PORT-001 | Implemented | - |
| PORT-02 | `PortfolioGeneratorWorker` generates the portfolio asynchronously with retry 3; the queue is `portfolio`. | TC-PORT-002 | Implemented | - |
| PORT-03 | The generator uses the full transcript, configured skill definitions with anchors, the final coverage map, universal L1-L5 anchors, and Gemini. | TC-PORT-003 | Implemented | - |
| PORT-04 | Status transitions are `pending → generating → complete` or `failed`. | TC-PORT-004, TC-PORT-005 | Implemented | - |
| PORT-05 | Each portfolio skill stores skill identity, discovered flag, AI level 1-5, confidence, up to 3 evidence quotes, and a competency summary. | TC-PORT-006, TC-PORT-007 | Implemented | - |
| PORT-06 | Generation validates that configured skills are all present in the AI response. | TC-PORT-008 | Not implemented; see R-09 | Not implemented: configured-skill completeness not validated (R-09). |
| PORT-07 | Regeneration is idempotent: existing portfolio skills are destroyed before re-creation. | TC-PORT-009 | Implemented | - |
| PORT-08 | If generation raises, status becomes `failed` with the error message. | TC-PORT-005, TC-PORT-010 | Implemented | - |
| PORT-09 | If retries are exhausted, status becomes `failed` with a retry message. | TC-PORT-011 | Implemented | - |
| PORT-10 | `GET /api/v1/sessions/:id/portfolio` returns `202 {status:"generating"}` when absent or generating; `200` with the portfolio when complete or failed. | TC-PORT-012, TC-PORT-013, TC-PORT-014, TC-PORT-015 | Implemented | - |
| PORT-11 | A failed portfolio can be regenerated; other statuses cannot. | TC-PORT-016, TC-PORT-017 | Implemented | - |
| PORT-12 | The portfolio UI polls every 5 seconds while generating. | TC-PORT-018 | Implemented | - |
| PORT-13 | The portfolio UI displays configured and discovered skills, level, confidence, evidence, summary, and low-confidence callout. | TC-PORT-019 | Implemented | - |
| PORT-14 | The portfolio UI exposes a Retry button when generation failed. | TC-PORT-020 | Implemented | - |
| PORT-15 | The portfolio UI exposes Transcript, PDF, JSON, and Fit/Gap controls. | TC-PORT-021 | Implemented | - |
| PORT-16 | An assessor can override the AI level with a 1-5 level and optional notes, creating or updating one override per skill. | TC-FIT-007, TC-PORT-022, TC-PORT-023 | Implemented | - |
| PORT-17 | Saving an override records the assessor user ID and timestamp. | TC-PORT-024 | Implemented | - |
| PORT-18 | Saving an override invalidates and regenerates all fit/gap reports for that portfolio. | TC-FIT-016 | Implemented | - |
| PORT-19 | Portfolio generation is blocked or flagged if the transcript is empty. | TC-PORT-025 | Not implemented | Not implemented; "blocked or flagged" undefined. |

### PRE - Candidate preflight

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| PRE-01 | The candidate page loads session info from the invite token before starting. | TC-PRE-001, TC-PRE-016 | Implemented | - |
| PRE-02 | The preflight checks OS/browser, internet speed, microphone, and audio output. Camera is optional unless `VITE_REQUIRE_CAMERA=true`. | TC-PRE-002, TC-PRE-003, TC-PRE-004 | Implemented | - |
| PRE-03 | Internet thresholds are download ≥ 8 Mbps, upload ≥ 1 Mbps, ping ≤ 300 ms. | TC-PRE-005, TC-PRE-006 | Implemented | - |
| PRE-04 | Each speed measurement runs three times and uses a trimmed average. | TC-PRE-007 | Implemented | - |
| PRE-05 | Custom speed-test endpoints can be supplied with `VITE_SPEED_TEST_PING_URL` and `VITE_SPEED_TEST_UPLOAD_URL`; otherwise external CDN/httpbin endpoints are used. | TC-PRE-008, TC-PRE-009 | Implemented | - |
| PRE-06 | If any required check fails, the start button remains disabled and a Retry button appears. | TC-PRE-010 | Implemented | - |
| PRE-07 | Microphone check acquires a stream and displays a live level bar. | TC-PRE-011 | Implemented | - |
| PRE-08 | Camera mode shows a local preview with a LIVE badge. | TC-PRE-012 | Implemented | - |
| PRE-09 | OS/browser compatibility is actually enforced (unsupported browsers are blocked). | TC-PRE-013 | Not implemented: detection runs but is always marked passed | Not implemented: compatibility detection always passes. |
| PRE-10 | Audio capture failure blocks or clearly reports the start failure. | TC-PRE-014 | Missing: capture errors are not surfaced | Missing: audio capture failure not surfaced. |
| PRE-11 | Candidate instructions state the interview is voice-only, no scripts, time-limited, mic active, and endable at any time. | TC-PRE-015 | Implemented | - |

### TAX - Skill taxonomy

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| TAX-01 | `GET /api/v1/skill_taxonomies` returns all taxonomy skills ordered by `skill_id`; `?category=` filters by category. | TC-TAX-001, TC-TAX-002, TC-TAX-003 | Implemented | - |
| TAX-02 | `GET /api/v1/skill_taxonomies/:skill_id` returns one skill or `404`. | TC-TAX-004, TC-TAX-005 | Implemented | - |
| TAX-03 | Taxonomy is read-only reference data; there are no create/update/delete routes. | TC-TAX-006 | Implemented | - |
| TAX-04 | The seed file creates 22 pilot skills across engineering, soft skills, and product/process categories. | TC-TAX-007 | Implemented for local seeding | - |
| TAX-05 | The web skill picker searches taxonomy labels client-side and copies scope/anchors into the assessment form. | TC-TAX-008 | Partially implemented | - |
| TAX-06 | Selecting a taxonomy skill preserves its `skill_id` and `scope_exclude`. | TC-TAX-009, TC-VAC-015 | Broken: sets `skill_id: undefined` and does not pass `scope_exclude` | Broken: skill_id set undefined; scope_exclude dropped. |

### VAC - Vacancy management

| Requirement | Description | Test cases | Status | Notes |
|---|---|---|---|---|
| VAC-01 | `GET /api/v1/vacancies` lists vacancies, newest first, paginated. | TC-VAC-001, TC-VAC-013 | Implemented | - |
| VAC-02 | `GET /api/v1/vacancies/:id` returns the vacancy and its skills with taxonomy anchors when available. | TC-VAC-002 | Implemented | - |
| VAC-03 | `POST /api/v1/vacancies` creates a vacancy and nested expected skills, setting `created_by`. | TC-VAC-003, TC-VAC-012 | Implemented | - |
| VAC-04 | `PUT /api/v1/vacancies/:id` updates the vacancy and nested skills. | TC-VAC-004 | Implemented | - |
| VAC-05 | `DELETE /api/v1/vacancies/:id` deletes the vacancy and its fit/gap reports. | TC-VAC-005 | Implemented, no UI control | - |
| VAC-06 | Role title is required; each vacancy skill requires a label and expected level 1-5. | TC-VAC-006, TC-VAC-007, TC-VAC-008, TC-VAC-012 | Implemented | - |
| VAC-07 | The UI can create and edit vacancies, choose expected skills, and set expected levels. | TC-VAC-009, TC-VAC-014 | Implemented | Anchor display is a UX enhancement; not explicitly required by VAC-07. |
| VAC-08 | The UI prevents a vacancy with zero expected skills. | TC-VAC-010 | Missing: the save button submits regardless | Missing: UI submits with zero skills. |
| VAC-09 | Editing a vacancy invalidates existing fit/gap reports. | TC-VAC-011 | Not implemented; see R-08 | Not implemented: vacancy edits do not invalidate reports (R-08). |

## Known gaps and ambiguities

| Requirement | Documented status | Test handling |
|---|---|---|
| AUTH-11 | Broken: no route in `App.tsx`; no API endpoint | Broken: no web route and no API endpoint. Test expected to fail. |
| AUTH-12 | Implemented by design; risk noted | Implemented by design; documented security risk. |
| AUTH-13 | Implemented; risk noted | Implemented; "first organization" ordering undefined. |
| ASMT-05 | Broken when sessions exist; see R-02 | Broken when sessions exist; BR-21 forbids deletion. Test asserts no false success. |
| ASMT-12 | Missing validation; see R-05 | Missing validation; API accepts zero skills (R-05). Test records current behaviour. |
| ASMT-15 | Missing: language is neither loaded into the form nor sent on update | Missing: edit UI does not load/send language. Test expected to fail. |
| COV-24 | Partial: no history table | Partial: no history table, only last_signal/timestamps. Full audit not verifiable. |
| END-13 | Not implemented | Not implemented: failed never assigned. Test expected to fail; trigger unspecified. |
| END-14 | Risk: message may be dropped; see R-11 | Risk: client may drop end message (R-11). Test checks delivery. |
| END-15 | Broken: recorded as `manual_candidate`; see R-06 | Broken: timer end recorded as manual_candidate (R-06). Test expected to fail. |
| EXP-07 | Missing: cross-tenant IDOR risk; see R-01 | Missing: export not tenant-scoped (R-01). Security test expected to fail. |
| EXP-08 | Ambiguous: silently exports without a fit/gap section | Ambiguous: nonexistent vacancy silently omits fit/gap. Test records actual behaviour. |
| FIT-11 | Missing: empty comparisons fail validation; see R-25 | Missing validation for empty vacancy (R-25). Error contract undefined. |
| FIT-12 | Not implemented; see R-08 | Not implemented: vacancy edit does not invalidate reports (R-08). |
| FIT-13 | Broken: API sends `expected_level`; column renders undefined | Broken UI: required_level is undefined (R-03). |
| FIT-14 | Broken: API never sends `is_override` | Broken UI: API never sends is_override. |
| FIT-17 | Missing: worker failure leaves the page polling; see R-23 | Missing: failure leaves the page polling (R-23). |
| INV-09 | Implemented by omission; ambiguity | Ambiguous: no link expiry or revocation exists. |
| INV-12 | Not implemented; see R-07 | Not implemented: concurrent interviews allowed (R-07). Rejection contract undefined. |
| IV-21 | Not implemented: the class exists but is never instantiated or referenced by the WebSocket middleware | Not implemented: ring buffer never instantiated. |
| IV-27 | Partially implemented: checks run on transcription events only, with a 60-second grace | Partial: ceiling checked on transcription events with 60s grace. |
| MON-11 | Missing role/ownership check; see R-13 | Missing: no role/ownership check (R-13). |
| PORT-06 | Not implemented; see R-09 | Not implemented: configured-skill completeness not validated (R-09). |
| PORT-19 | Not implemented | Not implemented; "blocked or flagged" undefined. |
| PRE-09 | Not implemented: detection runs but is always marked passed | Not implemented: compatibility detection always passes. |
| PRE-10 | Missing: capture errors are not surfaced | Missing: audio capture failure not surfaced. |
| TAX-06 | Broken: sets `skill_id: undefined` and does not pass `scope_exclude` | Broken: skill_id set undefined; scope_exclude dropped. |
| VAC-08 | Missing: the save button submits regardless | Missing: UI submits with zero skills. |
| VAC-09 | Not implemented; see R-08 | Not implemented: vacancy edits do not invalidate reports (R-08). |

---

**Totals:** 207 requirements mapped to 287 test cases (301 requirement-test links). No requirement is without a test.
