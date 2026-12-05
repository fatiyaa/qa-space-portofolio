# PRE — Candidate preflight / hardware check

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `PRE`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| PRE-01 | The candidate page loads session info from the invite token before starting. | `InterviewPage.tsx` | Implemented |
| PRE-02 | The preflight checks OS/browser, internet speed, microphone, and audio output. Camera is optional unless `VITE_REQUIRE_CAMERA=true`. | `HardwareCheck.tsx` | Implemented |
| PRE-03 | Internet thresholds are download ≥ 8 Mbps, upload ≥ 1 Mbps, ping ≤ 300 ms. | `internetSpeedTest.ts#DEFAULT_THRESHOLDS` | Implemented |
| PRE-04 | Each speed measurement runs three times and uses a trimmed average. | `internetSpeedTest.ts` | Implemented |
| PRE-05 | Custom speed-test endpoints can be supplied with `VITE_SPEED_TEST_PING_URL` and `VITE_SPEED_TEST_UPLOAD_URL`; otherwise external CDN/httpbin endpoints are used. | `internetSpeedTest.ts`, `web/.env.example` | Implemented |
| PRE-06 | If any required check fails, the start button remains disabled and a Retry button appears. | `HardwareCheck.tsx` | Implemented |
| PRE-07 | Microphone check acquires a stream and displays a live level bar. | `HardwareCheck.tsx#startAudioLevelMonitoring` | Implemented |
| PRE-08 | Camera mode shows a local preview with a LIVE badge. | `HardwareCheck.tsx` | Implemented |
| PRE-09 | OS/browser compatibility is actually enforced (unsupported browsers are blocked). | `HardwareCheck.tsx` | **Not implemented**: detection runs but is always marked passed |
| PRE-10 | Audio capture failure blocks or clearly reports the start failure. | `InterviewPage.tsx#startInterview` | **Missing**: capture errors are not surfaced |
| PRE-11 | Candidate instructions state the interview is voice-only, no scripts, time-limited, mic active, and endable at any time. | `InterviewPage.tsx` | Implemented |

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
