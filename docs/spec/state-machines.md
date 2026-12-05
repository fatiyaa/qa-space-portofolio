# State machines

> Part of the [AI Interview Platform specification](../spec.md).
> Scope: session, portfolio, coverage, fit/gap result.
> Source: working tree, 2026-12-05. Status: static review.

## Session

```text
pending ──(candidate WebSocket connect; StartHandler)──> active
pending ──(assessor end)────────────────────────────────> ended (manual_assessor)
pending ──(candidate WS end)────────────────────────────> ended (manual_candidate)
active  ──(assessor end)────────────────────────────────> ended (manual_assessor)
active  ──(candidate WS end)────────────────────────────> ended (manual_candidate)
active  ──(all configured skills covered)───────────────> ended (all_covered)
active  ──(server time ceiling + grace)─────────────────> ended (time_ceiling)
active  ──(Gemini failure after retries)────────────────> ended (error)
active  ──(browser absent 120s)─────────────────────────> ended (error)
ended   ──(repeat end)──────────────────────────────────> ended (idempotent)
```

`failed` exists in the enum but is never assigned by application code.

## Portfolio

```text
pending ──(worker starts)──> generating ──(success)──> complete
pending ──(worker error)───> failed
generating ──(error)───────> failed
failed ──(regenerate request)──> pending ──> generating ...
```

## Coverage

```text
not_yet ──(opening question)──> initiated ──(probe >= 2 + enough signal)──> partial
partial ──(probe >= 2 + enough signal)──> covered
covered ──(frozen)──> covered
```

Discovered skills start at `initiated` with probe count 1.

## Fit/gap result

`delta = candidate_effective_level - expected_level`

- `delta == 0` → `match`
- `delta > 0` → `exceed`
- `delta < 0` → `gap`
- no candidate skill → `not_assessed`

---

---

[Back to specification index](../spec.md)
