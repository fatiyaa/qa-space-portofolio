# MON — Live monitoring

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `MON`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| MON-01 | The assessor coverage WebSocket is `WS /ws/sessions/:id/coverage`. | `useCoverageWebSocket.ts`, middleware | Implemented |
| MON-02 | Authentication is accepted from an `Authorization` header or an initial `{ type: "auth", token }` message. | `coverage_websocket_middleware.rb` | Implemented |
| MON-03 | On connect, the server pushes current configured/discovered coverage and session status. | `send_current_state` | Implemented |
| MON-04 | The server subscribes to Redis `coverage:<session_id>` and forwards updates. | `subscribe_to_coverage_updates` | Implemented |
| MON-05 | The monitor shows per-skill state, probe count, last signal, progress bar, and discovered skills. | `LiveMonitorPage.tsx` | Implemented |
| MON-06 | The monitor polls the transcript every 3 seconds and shows the latest 10 turns. | `LiveMonitorPage.tsx` | Implemented |
| MON-07 | The monitor shows elapsed time since session start and connection status. | `ElapsedTimer`, `ConnectionStatus` | Implemented |
| MON-08 | The assessor can end the session from the monitor after confirmation, then navigates to the portfolio. | `handleEndSession` | Implemented |
| MON-09 | The monitor shows a session-ended banner and a link to the portfolio. | `LiveMonitorPage.tsx` | Implemented |
| MON-10 | An ended session disables the end button and stops polling. | `sessionEnded` effect | Implemented |
| MON-11 | Monitoring is restricted to assessors who own or are authorized for that session. | only tenant + valid JWT | **Missing** role/ownership check; see R-13 |

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
