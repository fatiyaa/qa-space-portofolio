# END — Session termination

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `END`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| END-01 | An assessor can end a session via `POST /api/v1/sessions/:id/end_session` with an optional reason. | `sessions_controller.rb#end_session` | Implemented |
| END-02 | The default assessor end reason is `manual_assessor`. | same | Implemented |
| END-03 | Ending an already-ended session returns `422` with `Session is already ended`. | same | Implemented |
| END-04 | Invalid end reasons return `422` with `Invalid end reason`. | same | Implemented |
| END-05 | Valid end reasons are `manual_candidate`, `manual_assessor`, `all_covered`, `time_ceiling`, `error`. | `Session::END_REASONS` | Implemented |
| END-06 | A candidate can end via WebSocket message `{ "type": "end_session" }`, recorded as `manual_candidate`. | `handle_browser_message` | Implemented |
| END-07 | `POST /api/v1/sessions/:token/audio_complete` ends an active session as `all_covered`, is idempotent, and returns `ended: true`. | `sessions_controller.rb#audio_complete` | Implemented |
| END-08 | Ending sets status `ended`, end reason, `ended_at`, duration in seconds, and creates a portfolio if absent. | `Sessions::EndHandler` | Implemented |
| END-09 | Ending enqueues portfolio generation. | `EndHandler#enqueue_portfolio_generation` | Implemented |
| END-10 | Ending publishes `session_status` to the coverage channel. | `EndHandler#publish_status_update` | Implemented |
| END-11 | Re-ending an `error` session manually upgrades the reason to `manual_candidate` or `manual_assessor`. | `EndHandler#call` | Implemented |
| END-12 | A `pending` session can be ended, producing a portfolio with no interview transcript. | no status guard in `end_session` or `EndHandler` | Implemented; questionable |
| END-13 | The session status `failed` is used when an unrecoverable failure occurs. | enum exists, no assignment | **Not implemented** |
| END-14 | Ending from the candidate UI reliably reaches the server. | `InterviewPage.tsx#endInterview` sends then immediately disconnects | **Risk**: message may be dropped; see R-11 |
| END-15 | The frontend timer records a `time_ceiling` end. | frontend sends generic `end_session` | **Broken**: recorded as `manual_candidate`; see R-06 |

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
