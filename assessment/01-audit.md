# 01 — Platform audit

> Scope: only the **13 failed test cases** in `docs/test/` as of the latest run.
> Evidence base: Postman API runs, Playwright results, and UI test results recorded in the test cases.
> This audit does not re-list passed tests.
>
> **Post-fix note:** this file is the pre-fix audit record. All findings below were
> fixed on the `fix/audit-findings-001-011` branch and covered by the Playwright
> suite. See [`03-release-decision.md`](03-release-decision.md) for the current
> release status.

## Executive summary

**Release status: BLOCKED**

- **P0:** 1 confirmed
- **P1:** 7 open
- **P2:** 3 open
- **P3:** 0

The platform works on its main paths, but it is not safe to put in front of a client tomorrow. The blocking pattern is **contract drift between the web and API**, plus several places where the API reports success without persisting or returning the promised data.

The clearest examples:

- UI-created assessment and vacancy skills store `skill_id = NULL`.
- Fit/gap UI expects `required_level` and `is_override`; the API sends `expected_level` and never sends `is_override`.
- Lists silently show only page 1 while the API already supports pagination.
- Delete-with-sessions and empty-vacancy requests return success instead of a controlled failure.
- A direct portfolio export lookup is not tenant-scoped, so a foreign portfolio can be downloaded.

One confirmed P0 exists: cross-tenant portfolio export (`AUD-001`).

## Systemic patterns

1. **Web/API contract drift.** The UI renders fields the API does not send, or sends field values the API stores incorrectly. Examples: `required_level` vs `expected_level`, missing `is_override`, and `skill_id` dropped by the picker.
2. **UI bypasses API capability.** The API returns pagination `meta`, but both list pages call the endpoint once and ignore it. Older records are unreachable from the UI.
3. **Success responses are not truthful.** Delete-with-sessions returns `200`, empty-vacancy fit/gap returns `202`, and export with an unknown vacancy returns `200`. The client cannot distinguish success from silently ignored failure.
4. **Taxonomy identity is lost at the seam.** The API expects `skill_id`, but the UI picker drops it before save.
5. **Test evidence can be misleading.** API tests pass because they bypass the UI. Green API results do not prove the cross-service path.
6. **Direct child-resource lookups bypass tenant scope.** Session-scoped routes inherit tenant filtering through `Session`, but direct portfolio routes use `Portfolio.find` and skip it. A Postman false positive hid this because the foreign portfolio ID was empty.

## Release-blocking findings

### AUD-001 — Cross-tenant portfolio export is allowed

- **Severity:** P0 Critical
- **Category:** Built wrong / security
- **Layer:** API
- **Failed tests:** `TC-EXP-008`
- **Impact:** Any authenticated assessor can download another tenant's completed portfolio, including candidate skill evidence and assessor notes, if they know or guess a portfolio ID.
- **Evidence:** `PortfoliosController#set_portfolio` uses unscoped `Portfolio.find(params[:id])`; `Portfolio` has no `tenant_id` and does not include `TenantScoped`. Playwright requested a real completed `globex` portfolio with a `test-corp` token and received `200` with globex portfolio JSON. The earlier Postman pass was a false positive because `globexPortfolioId` was empty, so the request URL was `/portfolios//export` and returned `404`.
- **Repro:** Seed a completed portfolio for tenant `globex`; as `test-corp`, call `GET /api/v1/portfolios/<globex-id>/export?format=json`. Response is `200` with foreign data.
- **Fix direction:** scope every direct portfolio lookup through its session tenant: `Portfolio.joins(:session).where(sessions: { tenant_id: current_tenant_id }).find(id)`. Apply to `set_portfolio`, `fitgap`, `regenerate_fitgap`, and `show_fitgap`; return `404` for foreign IDs.
- **Status:** Open

### AUD-002 — Taxonomy skill identity is lost in the UI

- **Severity:** P1 Major
- **Category:** Built wrong
- **Layer:** Web/DB seam
- **Failed tests:** `TC-TAX-009`, `TC-VAC-015`
- **Impact:** Assessment and vacancy skills lose their stable taxonomy code; fit/gap falls back to label matching and can mismatch or misreport skills.
- **Evidence:** `SkillPicker.tsx` returns `skill_id: undefined`; DB inspection shows `assessment_skills.skill_id` and `vacancy_skills.skill_id` are `NULL` for UI-created taxonomy skills. Direct API tests pass because their payload sends `skill_id`.
- **Repro:** Create an assessment or vacancy through the UI, select `SK-ENG-001`, save, then query the skill row. `skill_id` is null.
- **Fix direction:** preserve `s.skill_id`, change frontend types to `string`, backfill non-custom rows by unique label match.
- **Status:** Open

### AUD-003 — Assessment and vacancy lists ignore API pagination

- **Severity:** P1 Major
- **Category:** Built wrong / missing UI acceptance criteria
- **Layer:** Web
- **Failed tests:** `TC-ASMT-032`, `TC-VAC-013`
- **Impact:** Records after the first 20 are invisible in the UI; assessors must use the API manually.
- **Evidence:** `AssessmentListPage.tsx` and `VacancyListPage.tsx` call `list()` once and discard `meta`. The API already returns `current_page`, `total_pages`, `total_count`, and `per_page`.
- **Repro:** Create 25 assessments or vacancies. The UI shows 20 and has no pagination controls.
- **Fix direction:** add page state and Previous/Next controls driven by `meta`.
- **Status:** Open

### AUD-004 — Fit/gap required level renders undefined

- **Severity:** P1 Major
- **Category:** Built wrong
- **Layer:** Web/API contract
- **Failed tests:** `TC-FIT-020`
- **Impact:** Every comparison row shows an undefined required level, so the report cannot be trusted for a hiring decision.
- **Evidence:** `ComparisonTable.tsx` reads `c.required_level`; the API sends `expected_level`.
- **Repro:** Open a completed fit/gap report. The Required column is empty/undefined for every row.
- **Fix direction:** align the frontend type and render `expected_level`, or add `required_level` to the API response.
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

### AUD-006 — Error-session reason upgrade is rejected

- **Severity:** P1 Major
- **Category:** Built wrong
- **Layer:** API
- **Failed tests:** `TC-END-014`
- **Impact:** A session ended as `error` cannot be upgraded to `manual_assessor`/`manual_candidate`, leaving the audit reason wrong.
- **Evidence:** `POST /sessions/174/end_session` returned `422`; expected `200`, ended status, and `manual_assessor`.
- **Repro:** End a session with reason `error`, then end it again as the assessor.
- **Fix direction:** permit the documented upgrade path before the already-ended guard.
- **Status:** Open

### AUD-007 — Self-service signup is missing

- **Severity:** P1 Major
- **Category:** Built wrong / missing API contract
- **Layer:** Web/API
- **Failed tests:** `TC-AUTH-022`
- **Impact:** The documented signup journey cannot be completed; a new user has no self-service path.
- **Evidence:** `POST /api/v1/signup` returned `404`; no route or endpoint exists. The web has a signup page but no registered route.
- **Repro:** Navigate to `/signup` or call the signup endpoint.
- **Fix direction:** implement the route/API or remove the feature from the product scope and UI.
- **Status:** Open

### AUD-008 — Empty vacancy can queue a fit/gap report

- **Severity:** P1 Major
- **Category:** Built wrong
- **Layer:** API
- **Failed tests:** `TC-FIT-018`
- **Impact:** An invalid vacancy can start report generation, producing empty or misleading fit/gap output.
- **Evidence:** Request returned `202` instead of `422`/`400` for a vacancy with zero expected skills.
- **Repro:** Create an empty vacancy, request fit/gap for a completed portfolio, inspect the queued report.
- **Fix direction:** reject empty vacancy comparisons before enqueueing.
- **Status:** Open

### AUD-009 — Fit/gap override marker never appears

- **Severity:** P2 Minor
- **Category:** Built wrong
- **Layer:** Web/API contract
- **Failed tests:** `TC-FIT-021`
- **Impact:** A human-adjusted level looks identical to an AI level; the reader cannot tell an override happened.
- **Evidence:** `ComparisonTable.tsx` checks `c.is_override`; the fit/gap API never includes that field.
- **Repro:** Override a portfolio skill, regenerate fit/gap, open the report. The ✏ marker is absent.
- **Fix direction:** include `is_override` in the comparison payload and type.
- **Status:** Open

### AUD-010 — Export silently ignores an unknown vacancy

- **Severity:** P2 Minor
- **Category:** Ambiguous spec
- **Layer:** API
- **Failed tests:** `TC-EXP-009`
- **Impact:** A caller receives a “successful” export with no fit/gap section, with no indication that the request was invalid.
- **Evidence:** Export with `vacancy_id=999999` returned `200`; expected a clear `404`/`422`.
- **Repro:** Export a completed portfolio with an unknown vacancy ID.
- **Fix direction:** define the error contract and reject unknown vacancies.
- **Status:** Open

### AUD-011 — Vacancy form does not show L1–L5 anchor descriptions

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
| AUD-001 | P0 Critical | Built wrong / security | API | Direct portfolio export is not tenant-scoped | Foreign tenant can download candidate portfolio data | Real globex portfolio + test-corp token returned 200; Postman empty ID gave false 404 pass | `TC-EXP-008` | Open |
| AUD-002 | P1 Major | Built wrong | Web/DB | UI drops taxonomy `skill_id`; DB stores NULL | Skill identity lost; fit/gap label fallback can mismatch | `SkillPicker.tsx`; null rows in both skill tables | `TC-TAX-009`, `TC-VAC-015` | Open |
| AUD-003 | P1 Major | Built wrong / missing UI AC | Web | List pages ignore API pagination `meta` | Records after 20 are unreachable | `AssessmentListPage.tsx`, `VacancyListPage.tsx`; 25-record repro | `TC-ASMT-032`, `TC-VAC-013` | Open |
| AUD-004 | P1 Major | Built wrong | Web/API | Fit/gap reads `required_level`; API sends `expected_level` | Required column undefined; report unusable for decisions | `ComparisonTable.tsx`; open report | `TC-FIT-020` | Open |
| AUD-005 | P1 Major | Built wrong | API | DELETE assessment returns success when sessions block deletion | Client believes deleted; record remains | `DELETE /assessments/160` returned 200 | `TC-ASMT-009` | Open |
| AUD-006 | P1 Major | Built wrong | API | Error-session reason upgrade returns 422 | Audit reason cannot be corrected | `POST /sessions/174/end_session` returned 422 | `TC-END-014` | Open |
| AUD-007 | P1 Major | Built wrong / missing API contract | Web/API | Signup route and endpoint absent | Self-service signup impossible | `POST /api/v1/signup` returned 404 | `TC-AUTH-022` | Open |
| AUD-008 | P1 Major | Built wrong | API | Empty vacancy queues fit/gap | Invalid report generation | Fit/gap request returned 202 | `TC-FIT-018` | Open |
| AUD-009 | P2 Minor | Built wrong | Web/API | Fit/gap checks `is_override`; API never sends it | Human overrides are invisible | `ComparisonTable.tsx`; override then report | `TC-FIT-021` | Open |
| AUD-010 | P2 Minor | Ambiguous spec | API | Unknown vacancy silently omitted from export | Incomplete export looks successful | Export with `vacancy_id=999999` returned 200 | `TC-EXP-009` | Open |
| AUD-011 | P2 Minor | Missing spec | Web | Vacancy form omits L1–L5 anchor descriptions | Inconsistent expected-level selection | Vacancy form inspection | `TC-VAC-014` | Open |

## Built wrong vs missing or ambiguous spec

### Built wrong

| ID | Documented rule | Actual |
|---|---|---|
| AUD-001 | Portfolio export is restricted to the assessor's tenant | Foreign tenant portfolio returns 200 |
| AUD-002 | Taxonomy selection preserves `skill_id` | UI stores NULL |
| AUD-004 | Fit/gap displays the required level | Renders undefined |
| AUD-005 | Assessment with sessions cannot be deleted | Returns 200 success |
| AUD-006 | Error session can be re-ended with manual reason | Returns 422 |
| AUD-007 | Self-service signup exists | Route/API absent |
| AUD-008 | Empty vacancy cannot produce a report | Queues report |
| AUD-009 | Overridden levels are marked | Marker never renders |

### Missing or ambiguous spec

| ID | Feature | Missing or ambiguous input | What cannot be judged | Severity |
|---|---|---|---|---|
| AUD-003 | UI pagination | No explicit UI acceptance criteria, although API supports pagination | Whether page controls are required or only API pagination | P1 |
| AUD-007 | Signup | No signup request/response contract | Whether the feature is expected or should be removed | P1 |
| AUD-008 | Empty-vacancy error | Failure required, error code/message not defined | Exact expected response | P1 |
| AUD-010 | Export unknown vacancy | “Fails clearly” but no error contract | Expected status/body | P2 |
| AUD-011 | Vacancy anchors | No explicit requirement to show L1–L5 descriptions | Whether this is in scope | P2 |

## Release gate

**Current decision: BLOCKED.**

Do not ship until:

1. `AUD-001` is fixed: every direct portfolio lookup is tenant-scoped, and `TC-EXP-008` is verified against a real foreign portfolio ID, not an empty Postman variable.
2. `AUD-002` is fixed and non-custom rows are backfilled; verify `skill_id` through the UI-to-API-to-DB path.
3. `AUD-003` and `AUD-004` are fixed so records and required levels are actually reachable/visible.
4. `AUD-005`, `AUD-006`, `AUD-007`, and `AUD-008` are fixed or explicitly risk-accepted with a named owner and mitigation.
5. The failed test IDs are re-run green, not just the API suite:
   - `TC-ASMT-009`, `TC-ASMT-032`
   - `TC-AUTH-022`
   - `TC-END-014`
   - `TC-EXP-008`, `TC-EXP-009`
   - `TC-FIT-018`, `TC-FIT-020`, `TC-FIT-021`
   - `TC-TAX-009`
   - `TC-VAC-013`, `TC-VAC-014`, `TC-VAC-015`

**P2 items may ship only with documented acceptance**, but they must remain visible in the risk register. `AUD-010` and `AUD-011` are not release blockers if accepted; `AUD-009` should be fixed because it hides human overrides.
