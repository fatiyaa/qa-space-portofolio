# VAC — Vacancy management

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `VAC`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| VAC-01 | `GET /api/v1/vacancies` lists vacancies, newest first, paginated. | `vacancies_controller.rb#index` | Implemented |
| VAC-02 | `GET /api/v1/vacancies/:id` returns the vacancy and its skills with taxonomy anchors when available. | `#show`, `#vacancy_with_skills_json` | Implemented |
| VAC-03 | `POST /api/v1/vacancies` creates a vacancy and nested expected skills, setting `created_by`. | `#create` | Implemented |
| VAC-04 | `PUT /api/v1/vacancies/:id` updates the vacancy and nested skills. | `#update` | Implemented |
| VAC-05 | `DELETE /api/v1/vacancies/:id` deletes the vacancy and its fit/gap reports. | `#destroy`, `vacancy.rb` | Implemented, no UI control |
| VAC-06 | Role title is required; each vacancy skill requires a label and expected level 1-5. | `vacancy.rb`, `vacancy_skill.rb` | Implemented |
| VAC-07 | The UI can create and edit vacancies, choose expected skills, and set expected levels. | `VacancyNewPage.tsx`, `VacancyEditPage.tsx` | Implemented |
| VAC-08 | The UI prevents a vacancy with zero expected skills. | `VacancyNewPage.tsx` | **Missing**: the save button submits regardless |
| VAC-09 | Editing a vacancy invalidates existing fit/gap reports. | no invalidation code | **Not implemented**; see R-08 |

**Payload accepted by the API:**

```json
{
  "vacancy": {
    "role_title": "Senior Frontend Engineer",
    "culture_dimensions": "...",
    "competency_expectations": "...",
    "vacancy_skills_attributes": [
      { "id": 1, "skill_id": "SK-ENG-001", "skill_label": "React / Frontend Development Core", "expected_level": 3, "_destroy": false }
    ]
  }
}
```

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
