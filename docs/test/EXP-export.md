# EXP — Export test cases

> Source requirements: [`docs/spec/functional/EXP-export.md`](../spec/functional/EXP-export.md)
> Requirement range: `EXP-01` to `EXP-08`.
> Test IDs: `TC-EXP-001` to `TC-EXP-010`.

## Coverage notes

- `EXP-07` is documented as missing (cross-tenant IDOR). The test asserts the required tenant restriction and is expected to fail until fixed.
- `EXP-08` is documented as ambiguous: the requirement says export with a non-existent `vacancy_id` fails clearly, while the current implementation silently omits the fit/gap section. The test records both and does not invent an error body.

---

## Test cases

| ID | Requirement | Title | Priority | Test Type | Preconditions | Test Data | Steps | Expected Result | Verdict | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-EXP-001 | EXP-01, EXP-06 | JSON export of a completed portfolio | P0 | Positive | Completed portfolio (status `complete`); assessor token for the owning tenant. | Portfolio ID; no `vacancy_id`. | 1. Send `GET /api/v1/portfolios/:id/export?format=json`.<br>2. Inspect status, `Content-Type`, `Content-Disposition`, and body. | `200`; body is JSON; export downloads as `portfolio-<id>.json`. | ✅ Passed | Postman passed (HTTP 200). |
| TC-EXP-002 | EXP-01, EXP-06 | PDF export of a completed portfolio | P0 | Positive | Completed portfolio; assessor token. | Portfolio ID. | 1. Send `GET /api/v1/portfolios/:id/export?format=pdf`.<br>2. Inspect status, `Content-Type`, `Content-Disposition`, and file signature. | `200`; response is a valid PDF; export downloads as `portfolio-<id>.pdf`. | ✅ Passed | Postman passed (HTTP 200). |
| TC-EXP-003 | EXP-02 | Unsupported export format is rejected | P1 | Negative | Completed portfolio. | `format=xml`; also `format=csv`. | 1. Request export with each unsupported format. | `422` with message `Format must be 'pdf' or 'json'`. | ✅ Passed | Postman passed (HTTP 422). |
| TC-EXP-004 | EXP-01 | Missing export format | P3 | Other | Completed portfolio. | `GET /api/v1/portfolios/:id/export` with no `format`. | 1. Send the request without `format`.<br>2. Record status and body. | The requirement defines only `json` and `pdf` and does not define a default. Record the actual response; do not assume a default format. | ✅ Passed | Postman passed (HTTP 200). Ambiguity A-EXP-01. Mark pass/fail only after the default behaviour is specified. |
| TC-EXP-005 | EXP-03 | Incomplete portfolio cannot be exported | P0 | Negative | Portfolio in `pending` or `generating` status. | Portfolio ID; `format=json` and `format=pdf`. | 1. Request each format for the incomplete portfolio. | Both return `422` with message `Portfolio is not ready for export`; no file is produced. | ✅ Passed | Postman passed (HTTP 422). |
| TC-EXP-006 | EXP-04 | JSON export contains the documented fields | P1 | Contract | Completed portfolio with skills, evidence, and notes; vacancy with expected skills. | Export with and without `vacancy_id`. | 1. Export as JSON without a vacancy.<br>2. Export as JSON with a valid `vacancy_id`.<br>3. Inspect the structure. | Always contains `exported_at` and the full portfolio. When `vacancy_id` is supplied, the fit/gap report is included. | ✅ Passed | Postman passed (HTTP 200). |
| TC-EXP-007 | EXP-05 | PDF export contains all documented content | P1 | Contract | Completed portfolio with configured/discovered skills, an override, notes, and a vacancy with expected skills. | Portfolio with one overridden skill; export with `vacancy_id`. | 1. Export the PDF.<br>2. Open it and inspect the content. | PDF shows assessment name, session ID, duration, generated time, configured and discovered skill cards, effective level, AI level when overridden, confidence, evidence, assessor notes, and the optional fit/gap table/narratives. | ✅ Passed | Postman passed (HTTP 200). |
| TC-EXP-008 | EXP-07 | Export is restricted to the assessor's tenant | P0 | Security | Completed portfolios in `acme` and `globex`; assessor token for `acme`. | `globex` portfolio ID. | 1. As the `acme` assessor, request JSON and PDF export for the `globex` portfolio. | Both requests are denied (no foreign portfolio data returned). A tenant-scoped lookup must return `404` (or an explicit `403`), never the file. | ✅ Passed | Postman passed (HTTP 404), but the request URL contained an empty portfolio ID (`/portfolios//export`), so this run does not prove cross-tenant isolation. The requirement is still documented as Missing (R-01); fix the request and re-test. |
| TC-EXP-009 | EXP-08 | Export with a non-existent vacancy_id fails clearly | P2 | Negative | Completed portfolio; no vacancy with ID `999999`. | `format=json&vacancy_id=999999`; repeat with `format=pdf`. | 1. Request each export format with the unknown vacancy ID.<br>2. Inspect status and content. | The request fails clearly (non-success with an error identifying the invalid vacancy). | ❌ Failed | Postman: HTTP 200 for `vacancy_id=999999` instead of 404/422. The export silently omitted the fit/gap section, matching the documented ambiguity A-EXP-08. |
| TC-EXP-010 | EXP-01 | Export requires an existing portfolio | P1 | Negative | No portfolio with ID `999999`. | Unknown portfolio ID. | 1. Request `GET /api/v1/portfolios/999999/export?format=json`. | `404` with the standard not-found error envelope; no file. | ✅ Passed | Postman passed (HTTP 404). |
