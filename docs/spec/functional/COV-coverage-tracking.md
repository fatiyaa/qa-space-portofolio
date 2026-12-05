# COV — Coverage tracking

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `COV`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| COV-01 | Coverage rows are created from configured assessment skills with state `not_yet`, probe count 0. | `StartHandler#initialize_coverage_maps` | Implemented |
| COV-02 | After each candidate turn, a Sidekiq job analyzes the last 6 transcript turns with Gemini Flash. | `build_on_input_transcription`, `Coverage::Analyzer::TURNS_CONTEXT` | Implemented |
| COV-03 | Coverage states are `not_yet`, `initiated`, `partial`, `covered`. | model + DB enum | Implemented |
| COV-04 | Transitions are forward-only: `not_yet → initiated → partial → covered`. | `Coverage::StateEngine` | Implemented |
| COV-05 | A skill cannot advance to `partial` or `covered` with fewer than 2 probes. | `StateEngine.valid_transition?` | Implemented |
| COV-06 | A covered skill is frozen and cannot be updated again. | `Analyzer#parse_skill_updates` | Implemented |
| COV-07 | Probe count increases by at most 1 per analysis run, to counter the sliding window double-counting. | `Analyzer#parse_skill_updates` | Implemented |
| COV-08 | If the model proposes a multi-step jump, the engine advances one valid step at a time. | `StateEngine.resolve_state` | Implemented |
| COV-09 | Any skill mentioned outside the configured list is stored as a discovered skill with state `initiated`, probe count 1. | `CoverageAnalyzerWorker#create_discovered_skills` | Implemented |
| COV-10 | Discovered skills are capped at 10. | same | Implemented |
| COV-11 | A partial skill outside the analyzer's context window with at least 4 probes is auto-advanced to `covered`. | `advance_stale_partials` | Implemented |
| COV-12 | The current coverage map is injected into Gemini as hidden `[COVERAGE_MAP]...[/COVERAGE_MAP]` text before the AI's next turn. | `Coverage::MapInjector#injection_text` | Implemented |
| COV-13 | The injection contains skills, discovered skills, remaining time, remaining skill count, average minutes per skill, pacing bucket, and next priority. | `MapInjector` | Implemented |
| COV-14 | Pacing buckets are `ahead` (≥5 min/skill), `on_track` (≥3), `behind` (≥1.5), `critical` (<1.5). | `MapInjector#pacing_bucket` | Implemented |
| COV-15 | Priority is `not_yet > initiated > partial > covered`. | `MapInjector#priority_next` | Implemented |
| COV-16 | The interview may auto-end only when every configured skill is covered and no discovered skill is `initiated`. | `MapInjector#all_covered?` | Implemented |
| COV-17 | When all skills are covered, the API marks coverage pending and injects a wrap-up signal at a turn-safe point. | `schedule_coverage_wrap_up`, `handle_coverage_auto_end` | Implemented |
| COV-18 | If the AI ended with a question, the wrap-up waits for the candidate's response, with a 20-second silence fallback. | `wait_for_candidate_then_wrap_up` | Implemented |
| COV-19 | If the AI naturally closed, the API finalizes immediately. | `finalize_natural_close` | Implemented |
| COV-20 | Closing phrases in English and Indonesian are detected as a safety net, with a 15-second fallback finalizer. | `CLOSING_PHRASES`, `ai_closing_detected?` | Implemented |
| COV-21 | After `preparing_to_end`, the API polls up to 30 seconds for the session to end, then ends it directly. | `poll_for_session_end` | Implemented |
| COV-22 | Coverage updates are published on Redis channel `coverage:<session_id>` for the assessor monitor. | `CoverageAnalyzerWorker#publish_coverage_update` | Implemented |
| COV-23 | Coverage analysis failure is non-critical: it logs and the interview continues with the previous map. | worker `retry: 0`, rescue | Implemented |
| COV-24 | Coverage state changes are auditable. | only `last_signal` text and timestamps | **Partial**: no history table |

**Coverage formula summary:**

- `time_remaining_minutes = max(ceil((limit_seconds - elapsed_seconds) / 60), 0)`
- `avg_minutes_per_remaining_skill = remaining_minutes / remaining_skill_count`
- `pacing` is derived from that average.
- `priority_next` is the highest-priority uncovered configured skill.

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
