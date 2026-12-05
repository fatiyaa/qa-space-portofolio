# IV — Live interview, audio, and transcript

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `IV`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| IV-01 | The candidate audio WebSocket is `WS /ws/sessions/:id/audio?token=<invite_token>`. | `useAudioWebSocket.ts`, `audio_websocket_middleware.rb` | Implemented |
| IV-02 | The WebSocket accepts an invite token, or a JWT Bearer token as a fallback. | `auth_websocket_middleware.rb#authenticate_and_load` | Implemented |
| IV-03 | The WebSocket rejects missing auth, unknown session, ended session, or session-ID mismatch with `auth_failed` and closes; the JWT path also rejects an unknown tenant. | `authenticate_and_load` | Implemented |
| IV-04 | On first connect, the session becomes `active`, `started_at` is set, and coverage rows are initialized from assessment skills. | `Sessions::StartHandler` | Implemented |
| IV-05 | Coverage initialization is idempotent and does not duplicate rows. | `StartHandler#initialize_coverage_maps` | Implemented |
| IV-06 | The browser captures 16 kHz mono PCM with echo cancellation and noise suppression, and skips sustained silent frames after ~50 ms. | `useAudioCapture.ts`, `audio-worklet-processor.js` | Implemented |
| IV-07 | The browser plays 24 kHz Int16 PCM chunks sequentially. | `useAudioPlayback.ts` | Implemented |
| IV-08 | Mic input is suppressed while the AI speaks; it is reopened on `speaker_changed: candidate`. | `useAudioWebSocket.ts`, `InterviewPage.tsx`, backend `model_speaking` gate | Implemented |
| IV-09 | Gemini receives audio as `realtimeInput.audio` with `audio/pcm;rate=16000`. | `live_client.rb#audio_message` | Implemented |
| IV-10 | Gemini output audio is relayed to the browser and the first chunk of a turn sends `speaker_changed: ai`. | `audio_websocket_middleware.rb#build_on_audio` | Implemented |
| IV-11 | Candidate and AI transcript turns are persisted with monotonically increasing turn numbers; duplicates are ignored. | `build_on_input_transcription`, `build_on_output_transcription`, `save_transcript_turn` | Implemented |
| IV-12 | Transcript metadata/coverage JSON that leaks into output transcription is stripped before storage/display. | `sanitize_output_transcription` | Implemented |
| IV-13 | The browser shows the latest 10 transcript turns during the interview. | `InterviewPage.tsx#handleTranscript` | Implemented |
| IV-14 | Raw audio is not persisted by the API; only transcript text and timing fields are stored. | no audio table/blob; `transcript_turns` | Implemented |
| IV-15 | Control messages include `session_started`, `transcription`, `speaker_changed`, `preparing_to_end`, `reconnecting`, `reconnected`, `session_ended`, and `error`. | backend and `useAudioWebSocket.ts` | Implemented |
| IV-16 | If the browser disconnects, Gemini is kept alive for 120 seconds to allow refresh/reconnect. | `audio_websocket_middleware.rb#schedule_graceful_end` | Implemented |
| IV-17 | If the browser does not return in 120 seconds, the session ends with reason `error`. | same | Implemented |
| IV-18 | Unexpected Gemini close triggers up to 3 reconnects with 1, 2, and 4 second backoff, then ends with `error`. | `handle_gemini_close`, `RECONNECT_BACKOFF` | Implemented |
| IV-19 | Gemini GoAway triggers a transparent reconnect using the resumption token. | `handle_go_away` | Implemented |
| IV-20 | A proactive reconnect is scheduled around 510 seconds plus 0–29 seconds jitter, before Gemini's 10-minute limit. | `schedule_proactive_reconnect` | Implemented |
| IV-21 | Audio is buffered in a 60-second ring buffer for replay after reconnection. | `audio_ring_buffer.rb` | **Not implemented**: the class exists but is never instantiated or referenced by the WebSocket middleware |
| IV-22 | The frontend auto-reconnects its WebSocket up to 3 times with 1, 2, and 4 second delays. | `useAudioWebSocket.ts#RECONNECT_DELAYS` | Implemented |
| IV-23 | The frontend timer ends the interview at the assessment time limit. | `InterviewTimer.tsx`, `InterviewPage.tsx` | Implemented; end reason is wrong, see R-06 |
| IV-24 | The candidate can end the interview only after confirmation. | `InterviewPage.tsx` AlertDialog | Implemented |
| IV-25 | A disconnected session shows `Reconnecting...` and after 60 seconds shows a contact-the-interviewer warning. | `InterviewPage.tsx` | Implemented |
| IV-26 | A successful reconnect shows a prompt to say "check" or continue. | `InterviewPage.tsx` | Implemented |
| IV-27 | The API enforces the time ceiling server-side. | `check_time_ceiling`, `enforce_time_ceiling` | Partially implemented: checks run on transcription events only, with a 60-second grace |
| IV-28 | The API sends a 2-minute warning, 1-minute warning, then a wrap-up/ceiling signal. | `check_time_ceiling` | Implemented |
| IV-29 | Gaps in Gemini connection are covered by a silence pump that sends synthetic silent PCM to make VAD detect end-of-speech. | `live_client.rb#silence pump` | Implemented |
| IV-30 | An inactivity watchdog reconnects if Gemini is silent for 30 seconds while silence pumping. | `ensure_inactivity_watchdog` | Implemented |

**Interview start sequence (derived):**

1. Candidate passes preflight.
2. Browser opens audio WebSocket with invite token.
3. API authenticates the token/session and rejects ended sessions.
4. API ensures the assessment has a system prompt.
5. API calls `StartHandler` if the session is not active.
6. API loads transcript position and precomputes coverage text.
7. API opens Gemini Live, resumes if a resumption token exists, and sends setup.
8. On Gemini ready, API triggers the opening prompt (only when there is no resumption token) and sends `session_started`.
9. Browser enters `active` state, starts capture, and remains muted until the AI finishes speaking.

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
