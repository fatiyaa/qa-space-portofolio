# 01 — Platform audit

> Scope: only the **15 failed test cases** in `docs/test/` as of the latest run.
> Evidence base: Postman API runs plus UI test results recorded in the test cases.
> This audit does not re-list passed tests.

## Executive summary

**Release status: BLOCKED**

- **P0:** 0 confirmed
- **P1:** 9 open
- **P2:** 3 open
- **P3:** 0

The platform works on its main paths, but it is not safe to put in front of a client tomorrow. The blocking pattern is **contract drift between the web and API**, plus several places where the API reports success without persisting or returning the promised data.

The clearest examples:

- UI-created assessment and vacancy skills store `skill_id = NULL`.
- Fit/gap UI expects `required_level` and `is_override`; the API sends `expected_level` and never sends `is_override`.
- Lists silently show only page 1 while the API already supports pagination.
- Delete-with-sessions and empty-vacancy requests return success instead of a controlled failure.

No confirmed P0 exists in this evidence set.

## Systemic patterns

1. **Web/API contract drift.** The UI renders fields the API does not send, or sends field values the API stores incorrectly. Examples: `required_level` vs `expected_level`, missing `is_override`, and `skill_id` dropped by the picker.
2. **UI bypasses API capability.** The API returns pagination `meta`, but both list pages call the endpoint once and ignore it. Older records are unreachable from the UI.
3. **Success responses are not truthful.** Delete-with-sessions returns `200`, empty-vacancy fit/gap returns `202`, and export with an unknown vacancy returns `200`. The client cannot distinguish success from silently ignored failure.
4. **Taxonomy identity is lost at the seam.** The API expects `skill_id`, but the UI picker drops it before save.
5. **Security/configuration controls are inconsistent.** CORS fails both directions: allowed origin header missing, disallowed origin allowed. Invite URL ignores `APP_BASE_URL`.
6. **Test evidence can be misleading.** API tests pass because they bypass the UI. Green API results do not prove the cross-service path.

## Release-blocking findings

### AUD-001 — Taxonomy skill identity is lost in the UI

- **Severity:** P1 Major
- **Category:** Built wrong
- **Layer:** Web/DB seam
- **Failed tests:** `TC-TAX-009`, `TC-VAC-015`
- **Impact:** Assessment and vacancy skills lose their stable taxonomy code; fit/gap falls back to label matching and can mismatch or misreport skills.
- **Evidence:** `SkillPicker.tsx` returns `skill_id: undefined`; DB inspection shows `assessment_skills.skill_id` and `vacancy_skills.skill_id` are `NULL` for UI-created taxonomy skills. Direct API tests pass because their payload sends `skill_id`.
- **Repro:** Create an assessment or vacancy through the UI, select `SK-ENG-001`, save, then query the skill row. `skill_id` is null.
- **Fix direction:** preserve `s.skill_id`, change frontend types to `string`, backfill non-custom rows by unique label match.
- **Status:** Open

### AUD-002 — Assessment and vacancy lists ignore API pagination

- **Severity:** P1 Major
- **Category:** Built wrong / missing UI acceptance criteria
- **Layer:** Web
- **Failed tests:** `TC-ASMT-032`, `TC-VAC-013`
- **Impact:** Records after the first 20 are invisible in the UI; assessors must use the API manually.
- **Evidence:** `AssessmentListPage.tsx` and `VacancyListPage.tsx` call `list()` once and discard `meta`. The API already returns `current_page`, `total_pages`, `total_count`, and `per_page`.
- **Repro:** Create 25 assessments or vacancies. The UI shows 20 and has no pagination controls.
- **Fix direction:** add page state and Previous/Next controls driven by `meta`.
- **Status:** Open

### AUD-003 — Fit/gap required level renders undefined

- **Severity:** P1 Major
- **Category:** Built wrong
- **Layer:** Web/API contract
- **Failed tests:** `TC-FIT-020`
- **Impact:** Every comparison row shows an undefined required level, so the report cannot be trusted for a hiring decision.
- **Evidence:** `ComparisonTable.tsx` reads `c.required_level`; the API sends `expected_level`.
- **Repro:** Open a completed fit/gap report. The Required column is empty/undefined for every row.
- **Fix direction:** align the frontend type and render `expected_level`, or add `required_level` to the API response.
- **Status:** Open

### AUD-004 — Fit/gap override marker never appears

- **Severity:** P2 Minor
- **Category:** Built wrong
- **Layer:** Web/API contract
- **Failed tests:** `TC-FIT-021`
- **Impact:** A human-adjusted level looks identical to an AI level; the reader cannot tell an override happened.
- **Evidence:** `ComparisonTable.tsx` checks `c.is_override`; the fit/gap API never includes that field.
- **Repro:** Override a portfolio skill, regenerate fit/gap, open the report. The ✏ marker is absent.
- **Fix direction:** include `is_override` in the comparison payload and type.
- **Status:** Open

### AUD-005 — Assessment delete falsely reports success when sessions exist

- **Severity:** P1 Major
- **Category:** Built wrong
- **Layer:** API
- **Failed tests:** `TC-ASMT-009`
- **Impact:** The UI/API says the assessment was deleted while the record remains; users act on a false state.
- **Evidence:** `DELETE /api/v1/assessments/160` returned `200` with sessions present; expected `422`/`400` under the delete restriction.
- **Repro:** Create an assessment with a session, call DELETE, then fetch the assessment.
- **Fix direction:** return a validation error and keep the delete restriction truthful.
- **Status:** Open

### AUD-007 — Error-session reason upgrade is rejected

- **Severity:** P1 Major
- **Category:** Built wrong
- **Layer:** API
- **Failed tests:** `TC-END-014`
- **Impact:** A session ended as `error` cannot be upgraded to `manual_assessor`/`manual_candidate`, leaving the audit reason wrong.
- **Evidence:** `POST /sessions/174/end_session` returned `422`; expected `200`, ended status, and `manual_assessor`.
- **Repro:** End a session with reason `error`, then end it again as the assessor.
- **Fix direction:** permit the documented upgrade path before the already-ended guard.
- **Status:** Open

### AUD-009 — Invite URL ignores APP_BASE_URL

- **Severity:** P1 Major
- **Category:** Built wrong / configuration
- **Layer:** API
- **Failed tests:** `TC-INV-010`
- **Impact:** Invite links open the API host instead of the web app; candidates cannot reach the interview from the default local configuration.
- **Evidence:** Session creation returned `201`, but `invite_url` did not start with the configured `APP_BASE_URL`.
- **Repro:** Set `APP_BASE_URL` to the web origin, create a session, and inspect `invite_url`.
- **Fix direction:** build the URL from `APP_BASE_URL` and verify the deployed environment.
- **Status:** Open

### AUD-011 — Self-service signup is missing

- **Severity:** P1 Major
- **Category:** Built wrong / missing API contract
- **Layer:** Web/API
- **Failed tests:** `TC-AUTH-022`
- **Impact:** The documented signup journey cannot be completed; a new user has no self-service path.
- **Evidence:** `POST /api/v1/signup` returned `404`; no route or endpoint exists. The web has a signup page but no registered route.
- **Repro:** Navigate to `/signup` or call the signup endpoint.
- **Fix direction:** implement the route/API or remove the feature from the product scope and UI.
- **Status:** Open

### AUD-012 — Empty vacancy can queue a fit/gap report

- **Severity:** P1 Major
- **Category:** Built wrong
- **Layer:** API
- **Failed tests:** `TC-FIT-018`
- **Impact:** An invalid vacancy can start report generation, producing empty or misleading fit/gap output.
- **Evidence:** Request returned `202` instead of `422`/`400` for a vacancy with zero expected skills.
- **Repro:** Create an empty vacancy, request fit/gap for a completed portfolio, inspect the queued report.
- **Fix direction:** reject empty vacancy comparisons before enqueueing.
- **Status:** Open

### AUD-013 — CORS is misconfigured in both directions

- **Severity:** P1 Major
- **Category:** Built wrong / security configuration
- **Layer:** API edge
- **Failed tests:** `TC-OPS-007`, `TC-OPS-008`
- **Impact:** The allowed web origin may be blocked, while an unconfigured origin is allowed; this breaks the web or exposes the API to unwanted origins.
- **Evidence:** Allowed-origin response lacked `Access-Control-Allow-Origin`; disallowed origin received one.
- **Repro:** Send OPTIONS/requests with the configured origin and with `https://evil.example`; inspect CORS headers.
- **Fix direction:** derive allowed origins from `ALLOWED_ORIGINS`, reject others, and add a contract test.
- **Status:** Open

### AUD-014 — Export silently ignores an unknown vacancy

- **Severity:** P2 Minor
- **Category:** Ambiguous spec
- **Layer:** API
- **Failed tests:** `TC-EXP-009`
- **Impact:** A caller receives a “successful” export with no fit/gap section, with no indication that the request was invalid.
- **Evidence:** Export with `vacancy_id=999999` returned `200`; expected a clear `404`/`422`.
- **Repro:** Export a completed portfolio with an unknown vacancy ID.
- **Fix direction:** define the error contract and reject unknown vacancies.
- **Status:** Open

### AUD-015 — Vacancy form does not show L1–L5 anchor descriptions

- **Severity:** P2 Minor
- **Category:** Missing spec / UX gap
- **Layer:** Web
- **Failed tests:** `TC-VAC-014`
- **Impact:** Assessors set expected levels without seeing what each level means for the skill, causing inconsistent vacancy expectations.
- **Evidence:** Vacancy form renders only L1–L5 labels; taxonomy anchors are available but not shown.
- **Repro:** Add a taxonomy skill to a vacancy, inspect the expected-level controls.
- **Fix direction:** show the selected level description and an optional expandable all-anchors view. Confirm whether this is in scope.
- **Status:** Open

## Full risk register

| ID | Severity | Category | Layer | Finding | Impact | Evidence / Repro | Failed tests | Status |
|---|---|---|---|---|---|---|---|---|
| AUD-001 | P1 Major | Built wrong | Web/DB | UI drops taxonomy `skill_id`; DB stores NULL | Skill identity lost; fit/gap label fallback can mismatch | `SkillPicker.tsx`; null rows in both skill tables | `TC-TAX-009`, `TC-VAC-015` | Open |
| AUD-002 | P1 Major | Built wrong / missing UI AC | Web | List pages ignore API pagination `meta` | Records after 20 are unreachable | `AssessmentListPage.tsx`, `VacancyListPage.tsx`; 25-record repro | `TC-ASMT-032`, `TC-VAC-013` | Open |
| AUD-003 | P1 Major | Built wrong | Web/API | Fit/gap reads `required_level`; API sends `expected_level` | Required column undefined; report unusable for decisions | `ComparisonTable.tsx`; open report | `TC-FIT-020` | Open |
| AUD-004 | P2 Minor | Built wrong | Web/API | Fit/gap checks `is_override`; API never sends it | Human overrides are invisible | `ComparisonTable.tsx`; override then report | `TC-FIT-021` | Open |
| AUD-005 | P1 Major | Built wrong | API | DELETE assessment returns success when sessions block deletion | Client believes deleted; record remains | `DELETE /assessments/160` returned 200 | `TC-ASMT-009` | Open |
| AUD-007 | P1 Major | Built wrong | API | Error-session reason upgrade returns 422 | Audit reason cannot be corrected | `POST /sessions/174/end_session` returned 422 | `TC-END-014` | Open |
| AUD-009 | P1 Major | Built wrong / config | API | `invite_url` ignores `APP_BASE_URL` | Candidate cannot open interview link | Create session; inspect `invite_url` | `TC-INV-010` | Open |
| AUD-011 | P1 Major | Built wrong / missing API contract | Web/API | Signup route and endpoint absent | Self-service signup impossible | `POST /api/v1/signup` returned 404 | `TC-AUTH-022` | Open |
| AUD-012 | P1 Major | Built wrong | API | Empty vacancy queues fit/gap | Invalid report generation | Fit/gap request returned 202 | `TC-FIT-018` | Open |
| AUD-013 | P1 Major | Built wrong / security | API edge | CORS misses allowed origin and allows disallowed origin | Web blocked or API exposed | OPTIONS requests with allowed/evil origins | `TC-OPS-007`, `TC-OPS-008` | Open |
| AUD-014 | P2 Minor | Ambiguous spec | API | Unknown vacancy silently omitted from export | Incomplete export looks successful | Export with `vacancy_id=999999` returned 200 | `TC-EXP-009` | Open |
| AUD-015 | P2 Minor | Missing spec | Web | Vacancy form omits L1–L5 anchor descriptions | Inconsistent expected-level selection | Vacancy form inspection | `TC-VAC-014` | Open |

## Built wrong vs missing or ambiguous spec

### Built wrong

| ID | Documented rule | Actual |
|---|---|---|
| AUD-001 | Taxonomy selection preserves `skill_id` | UI stores NULL |
| AUD-003 | Fit/gap displays the required level | Renders undefined |
| AUD-004 | Overridden levels are marked | Marker never renders |
| AUD-005 | Assessment with sessions cannot be deleted | Returns 200 success |
| AUD-007 | Error session can be re-ended with manual reason | Returns 422 |
| AUD-009 | Invite URL uses `APP_BASE_URL` | Uses wrong base |
| AUD-011 | Self-service signup exists | Route/API absent |
| AUD-012 | Empty vacancy cannot produce a report | Queues report |
| AUD-013 | CORS allows configured origins only | Both directions wrong |

### Missing or ambiguous spec

| ID | Feature | Missing or ambiguous input | What cannot be judged | Severity |
|---|---|---|---|---|
| AUD-002 | UI pagination | No explicit UI acceptance criteria, although API supports pagination | Whether page controls are required or only API pagination | P1 |
| AUD-011 | Signup | No signup request/response contract | Whether the feature is expected or should be removed | P1 |
| AUD-012 | Empty-vacancy error | Failure required, error code/message not defined | Exact expected response | P1 |
| AUD-014 | Export unknown vacancy | “Fails clearly” but no error contract | Expected status/body | P2 |
| AUD-015 | Vacancy anchors | No explicit requirement to show L1–L5 descriptions | Whether this is in scope | P2 |

## Release gate

**Current decision: BLOCKED.**

Do not ship until:

1. `AUD-001` is fixed and non-custom rows are backfilled; verify `skill_id` through the UI-to-API-to-DB path.
2. `AUD-002` and `AUD-003` are fixed so records and required levels are actually reachable/visible.
3. `AUD-005`, `AUD-007`, `AUD-009`, `AUD-011`, `AUD-012`, and `AUD-013` are fixed or explicitly risk-accepted with a named owner and mitigation.
4. The failed test IDs are re-run green, not just the API suite:
   - `TC-ASMT-009`, `TC-ASMT-032`
   - `TC-AUTH-022`
   - `TC-END-014`
   - `TC-EXP-009`
   - `TC-FIT-018`, `TC-FIT-020`, `TC-FIT-021`
   - `TC-INV-010`
   - `TC-OPS-007`, `TC-OPS-008`
   - `TC-TAX-009`
   - `TC-VAC-013`, `TC-VAC-014`, `TC-VAC-015`

**P2 items may ship only with documented acceptance**, but they must remain visible in the risk register. `AUD-014` and `AUD-015` are not release blockers if accepted; `AUD-004` should be fixed because it hides human overrides.
