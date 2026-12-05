# ASMT — Assessment management

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `ASMT`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| ASMT-01 | `GET /api/v1/assessments` lists assessments, newest first, with pagination and a `latest_session` summary. | `assessments_controller.rb#index`, `#assessment_json` | Implemented |
| ASMT-02 | `GET /api/v1/assessments/:id` returns the assessment plus ordered skills and all L1-L5 anchors. | `#show`, `#assessment_with_skills_json` | Implemented |
| ASMT-03 | `POST /api/v1/assessments` creates an assessment and nested skills, sets `created_by`, and enqueues system-prompt generation. | `#create` | Implemented |
| ASMT-04 | `PUT /api/v1/assessments/:id` updates fields and nested skills and re-enqueues system-prompt generation. | `#update` | Implemented |
| ASMT-05 | `DELETE /api/v1/assessments/:id` deletes the assessment and returns `{ message: "Assessment deleted" }`. | `#destroy` | **Broken** when sessions exist; see R-02 |
| ASMT-06 | Assessment name is required. | `assessment.rb` | Implemented |
| ASMT-07 | Time limit must be one of 10, 30, 45, 60, or 90 minutes. | model validation + DB check | Implemented |
| ASMT-08 | Language must be `en` or `id`, or nil; database default is `en`; API serializes nil as `en`. | `assessment.rb`, `schema.rb`, `assessment_json` | Implemented |
| ASMT-09 | Every assessment skill requires a label and all five anchors; display order and expected level are validated. | `assessment_skill.rb` | Implemented |
| ASMT-10 | Nested skills can be added, removed, and reordered; removed skills use `_destroy`. | `accepts_nested_attributes_for`, controllers, drag-and-drop in web | Implemented |
| ASMT-11 | The UI requires at least one skill before create/update. | `AssessmentNewPage.tsx`, `AssessmentEditPage.tsx` | Implemented in web only |
| ASMT-12 | The API accepts an assessment with zero skills. | absence of validation in `Assessment` | **Missing validation**; see R-05 |
| ASMT-13 | The UI can add a taxonomy skill or a fully custom skill. Custom skills require name, `scope_include`, and L1-L5 anchors. | `SkillPicker.tsx`, `CustomSkillForm.tsx` | Implemented |
| ASMT-14 | The UI lets the assessor set expected level L1-L5, defaulting to L3. | `SkillCard.tsx`, `LevelRadio.tsx` | Implemented |
| ASMT-15 | The edit UI preserves the assessment language. | `AssessmentEditPage.tsx` | **Missing**: language is neither loaded into the form nor sent on update |
| ASMT-16 | `SystemPromptCompiler` builds the interview prompt from intro, agenda, rules, coverage guidance, pacing, tone, and opening sections. | `system_prompt_compiler.rb` | Implemented |
| ASMT-17 | The prompt instructs the model to conduct the interview in English or Bahasa Indonesia, never to switch language, and never to close without a valid `wrap_up` signal. | `system_prompt_compiler.rb` | Implemented |
| ASMT-18 | The prompt includes anti-injection rules and a secret signal token `SYS-TC-7x9k`. | `system_prompt_compiler.rb`, `audio_websocket_middleware.rb` | Implemented |
| ASMT-19 | Prompt generation is asynchronous and retried up to 3 times. | `system_prompt_generator_worker.rb` | Implemented |
| ASMT-20 | If the prompt is missing at WebSocket connect, the API regenerates it synchronously before starting Gemini. | `audio_websocket_middleware.rb#ensure_system_prompt` | Implemented |

**Assessment payload accepted by the API:**

```json
{
  "assessment": {
    "name": "Senior Frontend Engineer",
    "time_limit_min": 45,
    "language": "en",
    "assessment_skills_attributes": [
      {
        "id": 1,
        "skill_id": "SK-ENG-001",
        "skill_label": "React / Frontend Development Core",
        "is_custom": false,
        "scope_include": "...",
        "scope_exclude": "...",
        "l1_anchor": "...",
        "l2_anchor": "...",
        "l3_anchor": "...",
        "l4_anchor": "...",
        "l5_anchor": "...",
        "expected_level": 3,
        "display_order": 0,
        "_destroy": false
      }
    ]
  }
}
```

**Important limitation:** The web list page requests only page 1 and does not expose pagination controls (`AssessmentListPage.tsx`), although the API paginates at 20 per page by default.

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
