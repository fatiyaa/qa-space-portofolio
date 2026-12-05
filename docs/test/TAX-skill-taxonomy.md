# TAX — Skill taxonomy test cases

> Source requirements: [`docs/spec/functional/TAX-skill-taxonomy.md`](../spec/functional/TAX-skill-taxonomy.md)
> Requirement range: `TAX-01` to `TAX-06`.
> Test IDs: `TC-TAX-001` to `TC-TAX-009`.

## Coverage notes

- `TAX-06` is documented as broken: the picker sets `skill_id: undefined` and drops `scope_exclude`. Its test states the target behaviour and is expected to fail until fixed.
- Taxonomy is read-only reference data; there are no write routes by design.

---

## Test cases

| ID | Requirement | Title | Priority | Test Type | Preconditions | Test Data | Steps | Expected Result | Verdict | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-TAX-001 | TAX-01 | List taxonomy skills ordered by skill_id | P1 | Positive | Taxonomy seeded; assessor token. | None. | 1. Send `GET /api/v1/skill_taxonomies`.<br>2. Inspect order and payload. | `200 { skill_taxonomies }`; skills ordered ascending by `skill_id`; each includes taxonomy fields and anchors. | ✅ Passed | Postman passed (HTTP 200). |
| TC-TAX-002 | TAX-01 | Filter taxonomy by category | P1 | Positive | Seeded taxonomy spanning engineering, soft skills, and product/process. | `?category=engineering`. | 1. Request the filtered list.<br>2. Compare with unfiltered list. | Only skills in the requested category are returned; all belong to that category. | ✅ Passed | Postman passed (HTTP 200). |
| TC-TAX-003 | TAX-01 | Unknown category returns an empty list | P3 | Negative | Seeded taxonomy. | `?category=does-not-exist`. | 1. Request the filtered list. | `200` with an empty `skill_taxonomies` array; no error. | ✅ Passed | Postman passed (HTTP 200). |
| TC-TAX-004 | TAX-02 | Show one taxonomy skill | P1 | Positive | Seeded taxonomy. | Existing `skill_id`, e.g. `SK-ENG-001`. | 1. Send `GET /api/v1/skill_taxonomies/SK-ENG-001`. | `200 { skill }` with the full taxonomy record, including scope and L1–L5 anchors. | ✅ Passed | Postman passed (HTTP 200). |
| TC-TAX-005 | TAX-02 | Unknown taxonomy skill returns 404 | P1 | Negative | None. | `skill_id=SK-UNKNOWN`. | 1. Send the GET request. | `404` with the standard not-found envelope. | ✅ Passed | Postman passed (HTTP 404). |
| TC-TAX-006 | TAX-03 | Taxonomy write routes do not exist | P1 | Negative | Assessor token. | `POST /api/v1/skill_taxonomies`, `PUT /api/v1/skill_taxonomies/SK-ENG-001`, `DELETE /api/v1/skill_taxonomies/SK-ENG-001`. | 1. Send each request. | Requests are not routed to a write action (typically `404`/`405`); no taxonomy record changes. | ✅ Passed | Postman passed (HTTP 404). |
| TC-TAX-007 | TAX-04 | Seed creates 22 pilot skills | P2 | Other | Run the documented seed in a clean local database. | `api/db/seeds.rb`. | 1. Run the seed.<br>2. Count taxonomy skills and their categories. | 22 pilot skills exist across engineering, soft skills, and product/process categories. | ✅ Passed | Postman passed (HTTP 200). |
| TC-TAX-008 | TAX-05 | Skill picker searches labels and copies taxonomy data | P1 | UI | Taxonomy seeded; assessor on assessment create/edit page. | Search term matching a taxonomy label. | 1. Open the skill picker.<br>2. Type the search term.<br>3. Select a result.<br>4. Inspect the assessment form fields. | Results filter client-side by label; selection copies scope and anchors into the assessment skill form. | ✅ Passed | Manual UI test passed; observed behaviour matched the expected result. |
| TC-TAX-009 | TAX-06 | Selecting a taxonomy skill preserves skill_id and scope_exclude | P1 | UI | Seeded taxonomy skill with a non-empty `scope_exclude`; assessor on assessment create page. | Taxonomy skill `SK-ENG-001`. | 1. Select the taxonomy skill.<br>2. Save the assessment and fetch it.<br>3. Inspect `skill_id` and `scope_exclude`. | The assessment skill keeps `skill_id: "SK-ENG-001"` and the taxonomy `scope_exclude` value. | ❌ Failed | UI test failed: `SkillPicker` returns `skill_id: undefined`, so `assessment_skills.skill_id` is saved as null. DB inspection confirmed the missing taxonomy code; `scope_exclude` is also not copied. API tests pass because they send `skill_id` directly. Fix the picker and frontend types, then backfill non-custom rows. |
