# MON — Live monitoring test cases

> Source requirements: [`docs/spec/functional/MON-live-monitoring.md`](../spec/functional/MON-live-monitoring.md)
> Requirement range: `MON-01` to `MON-11`.
> Test IDs: `TC-MON-001` to `TC-MON-013`.

## Coverage notes

- `MON-11` is documented as missing: only tenant + a valid JWT are checked, with no role/ownership check. The test asserts the required restriction and is expected to fail until fixed.

---

## Test cases

| ID | Requirement | Title | Priority | Test Type | Preconditions | Test Data | Steps | Expected Result | Verdict | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-MON-001 | MON-01 | Coverage WebSocket uses the documented path | P0 | Contract | Active session; assessor token. | `WS /ws/sessions/<session_id>/coverage`. | 1. Open the WebSocket at the documented path with a valid token. | Connection is accepted; the server begins pushing coverage state. |  | - |
| TC-MON-002 | MON-02 | Authentication via Authorization header | P0 | Positive | Valid assessor token. | `Authorization: Bearer <token>` during upgrade. | 1. Connect using the header. | Connection is authenticated and receives initial state. |  | - |
| TC-MON-003 | MON-02 | Authentication via initial auth message | P0 | Positive | Valid assessor token; client can send an initial message. | `{ "type": "auth", "token": "<token>" }`. | 1. Open the WebSocket without a header.<br>2. Send the auth message. | Connection is authenticated and receives initial state. |  | - |
| TC-MON-004 | MON-02, AUTH-05 | Missing or invalid auth is denied | P0 | Negative | WebSocket reachable. | No header/no auth message; then an invalid token. | 1. Connect without auth.<br>2. Connect and send an invalid token. | Both are rejected; no coverage data is sent. |  | - |
| TC-MON-005 | MON-03 | On connect the server pushes current coverage and status | P1 | Positive | Session with configured and discovered skills. | Active session. | 1. Connect the monitor socket.<br>2. Inspect the first messages. | Server pushes current configured skills, discovered skills, and session status without waiting for a change. |  | - |
| TC-MON-006 | MON-04 | Redis coverage updates are forwarded to the monitor | P1 | Integration | Monitor connected; ability to publish/trigger coverage update. | Coverage state change. | 1. Trigger a coverage update.<br>2. Observe the socket. | The update is received as a `coverage_update` with the changed skill data. |  | - |
| TC-MON-007 | MON-05 | Monitor displays per-skill coverage details | P1 | UI | Session with mixed skill states and at least one discovered skill. | `not_yet`, `initiated`, `partial`, `covered`; probes 0–3. | 1. Open the live monitor.<br>2. Inspect each skill row. | Each row shows state, probe count, last signal, a progress bar, and discovered skills are shown separately. | ✅ Passed | Manual UI test passed; observed behaviour matched the expected result. |
| TC-MON-008 | MON-06 | Monitor polls transcript every three seconds and shows ten turns | P1 | UI | Active session with 12+ turns. | 12 turns. | 1. Observe the transcript panel and network requests. | Transcript polls every 3 seconds; the latest 10 turns are displayed. | ✅ Passed | Manual UI test passed; observed behaviour matched the expected result. |
| TC-MON-009 | MON-07 | Monitor shows elapsed time and connection status | P2 | UI | Active session started at a known time. | None. | 1. Open the monitor.<br>2. Observe the timer and connection indicator.<br>3. Disconnect the socket. | Elapsed time since session start is shown and updates; connection status reflects connected/disconnected. | ✅ Passed | Manual UI test passed; observed behaviour matched the expected result. |
| TC-MON-010 | MON-08 | Assessor ends the session from the monitor after confirmation | P0 | E2E | Active session; monitor open. | None. | 1. Click End Session.<br>2. Confirm.<br>3. Observe navigation and session status. | Session ends with `manual_assessor`; the assessor is navigated to the portfolio. |  | - |
| TC-MON-011 | MON-09 | Ended session shows a banner and portfolio link | P1 | UI | Session ended while the monitor is open. | None. | 1. End the session (or receive `session_status` ended).<br>2. Observe the monitor. | A session-ended banner is shown with a link to the portfolio. | ✅ Passed | Manual UI test passed; observed behaviour matched the expected result. |
| TC-MON-012 | MON-10 | Ended session disables the end button and stops polling | P1 | Boundary | Session ends while the monitor is open. | None. | 1. Observe the End Session control after the ended state.<br>2. Observe transcript polling. | End button is disabled; transcript/status polling stops. |  | - |
| TC-MON-013 | MON-11 | Monitoring is restricted to authorized assessors | P0 | Security | Two assessors in the same tenant; assessor B does not own/has no authorization for assessor A's session. | Assessor B token; session owned by A. | 1. Connect to the session coverage socket as assessor B.<br>2. Attempt to read transcript/coverage. | Access is denied because B is neither the owner nor authorized. |  | Requirement status is **Missing**: only tenant + valid JWT are checked (`R-13`). Expected to fail until a role/ownership check exists. The requirement does not define the exact denial code; record the actual response. |
