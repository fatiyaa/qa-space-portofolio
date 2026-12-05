# TAX — Skill taxonomy

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `TAX`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| TAX-01 | `GET /api/v1/skill_taxonomies` returns all taxonomy skills ordered by `skill_id`; `?category=` filters by category. | `skill_taxonomies_controller.rb#index` | Implemented |
| TAX-02 | `GET /api/v1/skill_taxonomies/:skill_id` returns one skill or `404`. | `#show` | Implemented |
| TAX-03 | Taxonomy is read-only reference data; there are no create/update/delete routes. | `routes.rb` | Implemented |
| TAX-04 | The seed file creates 22 pilot skills across engineering, soft skills, and product/process categories. | `api/db/seeds.rb` | Implemented for local seeding |
| TAX-05 | The web skill picker searches taxonomy labels client-side and copies scope/anchors into the assessment form. | `SkillPicker.tsx` | Partially implemented |
| TAX-06 | Selecting a taxonomy skill preserves its `skill_id` and `scope_exclude`. | `SkillPicker.tsx` | **Broken**: sets `skill_id: undefined` and does not pass `scope_exclude` |

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
