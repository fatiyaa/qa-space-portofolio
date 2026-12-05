# Error handling and edge states

> Part of the [AI Interview Platform specification](../spec.md).
> Scope: HTTP errors, failure matrix, client behaviour.
> Source: working tree, 2026-12-05. Status: static review.

## Error handling and edge-state behaviour

### API error mapping

| Condition | HTTP | Body |
|---|---|---|
| Missing token | 401 | `{errors:[{status:401,message:"Missing token"}]}` |
| Invalid/expired token | 401 | `{errors:[{status:401,message:<JWT reason>}]}` |
| Insufficient role | 403 | `{errors:[{status:403,message:"Unauthorized request"}]}` |
| Tenant not resolved | 403 | `{errors:[{status:403,message:"Tenant not found..."}]}` |
| Record not found | 404 | `{errors:[{status:404,message:"... not found"}]}` |
| Validation failure | 422 | first error message |
| Missing required parameter | 422 | message from `ActionController::ParameterMissing` |
| Rate limit | 429 | `{error:"Too many requests. Please try again later."}` |
| Unexpected error | 500 | production: `"An unexpected error occurred."`; development: exception message + backtrace |

### Failure matrix

| Failure | Current behaviour | Test implication |
|---|---|---|
| Candidate opens an invalid link | `candidate_info` 404; UI catches and shows "Interview Complete" | Verify expected error UX; currently misleading |
| Candidate link already ended | UI shows complete; WebSocket rejects | Verify idempotent terminal state |
| Browser mic permission denied | `HardwareCheck` marks microphone failed; start disabled | Verify retry and permission recovery |
| Audio capture fails after start | No user-facing error; interview may enter active UI | Needs a test for missing mic |
| Internet below thresholds | Start disabled; details shown | Verify thresholds and retry |
| External speed-test endpoints blocked | Test may fail even with good connection | Verify configurable endpoints |
| Gemini auth/config failure | WebSocket error/non-recoverable → complete | Verify user messaging |
| Gemini disconnect | Reconnect states, then error end after retries | Verify transcript continuity and end reason |
| Browser refresh | 120-second grace, session remains active | Verify resume, no duplicate opening |
| Browser closes permanently | Ended as `error` after 120s | Verify portfolio still generated |
| All skills covered | Wrap-up, drain, `audio_complete`, ended `all_covered` | Verify targeted end sequence |
| Candidate silent at wrap-up | 20-second fallback injects wrap-up | Verify no premature end |
| AI says closing phrase without signal | 15-second fallback finalizes | Verify no duplicate end |
| Time limit reached (client) | Ends as `manual_candidate`, not `time_ceiling` | Data-integrity test |
| Time limit reached (server) | Wrap-up, 60-second grace, ended `time_ceiling` | Verify server path |
| Assessor ends pending session | Portfolio created with no transcript; Gemini likely fails or produces empty content | Verify policy |
| Portfolio generation fails | status `failed`, UI Retry | Verify retry |
| Fit/gap generation fails | No status; page polls indefinitely | Needs failure-state test |
| Empty vacancy | Fit/gap comparisons empty → validation failure | Verify |
| Override saved | All fit/gap reports destroyed and re-queued | Verify report availability window and data loss risk |
| Assessment delete with sessions | `restrict_with_error` returns false but response says deleted | Verify API truthfulness |
| Cross-tenant ID | Direct portfolio/portfolio-skill access succeeds | Security test |
| Concurrent candidate devices | Two Gemini sessions and colliding turn numbers | Concurrency test |
| Empty assessment (API only) | No coverage rows; auto-end never triggers | Validation test |

### Error-handling observations

- Many web loaders use `.catch(() => {})` or `.catch(() => setError(true))` with generic messages. Missing data can appear as an empty state rather than an error (invite page, edit page, portfolio page).
- The candidate page treats any `candidate_info` failure as "Interview Complete".
- `PortfolioPage` treats the string status `"generating"` and portfolio statuses `"generating"`/`"pending"` as generating.
- `FitGapReportPage` only triggers generation on `404`; other errors are swallowed.
- `endInterview` sends `end_session` and disconnects immediately; delivery is not guaranteed.
- `StartHandler` and `EndHandler` rescue Redis publish failures so they do not block state changes.
- `AudioWebSocketMiddleware` ends with `error` after 3 failed Gemini reconnects.
- `CoverageAnalyzerWorker` is intentionally non-retrying; a failed analysis leaves the old map.

---

---

[Back to specification index](../spec.md)
