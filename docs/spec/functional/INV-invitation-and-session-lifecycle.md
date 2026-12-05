# INV — Candidate invitation and session lifecycle

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `INV`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| INV-01 | An assessor creates a session under an assessment with an optional candidate name and candidate ID. | `sessions_controller.rb#create` | Implemented |
| INV-02 | A new session starts as `pending`, receives a 64-character random invite token, and returns an `invite_url`. | `session.rb`, `#create` | Implemented |
| INV-03 | `GET /api/v1/assessments/:assessment_id/sessions` lists sessions newest first. | `#index` | Implemented |
| INV-04 | The invite page lists sessions, shows pending/live/completed/failed status, polls every 5 seconds while any session is not ended, and copies invite links. | `AssessmentInvitePage.tsx` | Implemented |
| INV-05 | The invite page links pending sessions to "copy link", live sessions to "Monitor", and ended non-error sessions to "Results". | `AssessmentInvitePage.tsx#SessionRow` | Implemented |
| INV-06 | The candidate-facing session info endpoint `GET /api/v1/sessions/:token/candidate` requires no JWT and returns session ID, role title, time limit, and status. | `#candidate_info` | Implemented |
| INV-07 | An invalid invite token returns `404`. | `#candidate_info`, `#audio_complete` | Implemented |
| INV-08 | Invite URL is `APP_BASE_URL + /interview/:token`. | `session.rb#invite_url` | Implemented; default configuration is wrong for local web |
| INV-09 | Invite links expire only when the session ends; there is no separate expiry or revocation. | absence of expiry field/logic | Implemented by omission; ambiguity |
| INV-10 | Session status is `pending`, `active`, `ended`, or `failed`. | `session.rb`, DB enum | Partially used: `failed` is never assigned |
| INV-11 | The UI can create only one session per invite click; there is no bulk or resend flow. | `AssessmentInvitePage.tsx` | Implemented |
| INV-12 | The UI blocks starting a second concurrent interview on the same invite token. | none | **Not implemented**; see R-07 |

**Invite URL example (default local configuration):**

`APP_BASE_URL=http://localhost:3001` produces `http://localhost:3001/interview/<token>`, but the web app runs on `http://localhost:5173`. Unless `APP_BASE_URL` is pointed at the web origin, the link opens the API host and does not reach the candidate page.

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
