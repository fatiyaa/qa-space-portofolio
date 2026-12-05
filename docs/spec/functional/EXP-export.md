# EXP — Export

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `EXP`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| EXP-01 | `GET /api/v1/portfolios/:id/export?format=` accepts `json` or `pdf` and exports a completed portfolio. | `portfolios_controller.rb#export` | Implemented |
| EXP-02 | Unsupported format returns `422 Format must be 'pdf' or 'json'`. | same | Implemented |
| EXP-03 | Incomplete portfolio returns `422 Portfolio is not ready for export`. | same | Implemented |
| EXP-04 | JSON export contains `exported_at`, the full portfolio, and optionally the fit/gap report for `vacancy_id`. | `build_export_json` | Implemented |
| EXP-05 | PDF export contains assessment name, session ID, duration, generated time, configured/discovered skill cards, effective level, AI level when overridden, confidence, evidence, assessor notes, and optional fit/gap table/narratives. | `Exports::PdfGenerator` | Implemented |
| EXP-06 | PDF export downloads as `portfolio-<id>.pdf`; JSON as `portfolio-<id>.json`. | controller | Implemented |
| EXP-07 | Export is limited to the assessor's tenant. | `Portfolio.find` without tenant scope | **Missing**: cross-tenant IDOR risk; see R-01 |
| EXP-08 | Export with a non-existent `vacancy_id` fails clearly. | `Vacancy.find_by` can be nil | **Ambiguous**: silently exports without a fit/gap section |

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
