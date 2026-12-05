# API and WebSocket contracts

> Part of the [AI Interview Platform specification](../spec.md).
> Scope: REST endpoints, WebSocket messages, shared conventions.
> Source: working tree, 2026-12-05. Status: static review.

## API contract

### Common conventions

- Base path: `/api/v1`.
- Content type: JSON.
- Success responses are **not** wrapped in a `data` envelope by the API.
- Error shape: `{ "errors": [ { "status": 422, "message": "...", "detail": "..." } ] }`.
- Rate-limit error shape is different: `{ "error": "Too many requests. Please try again later." }`.
- Pagination meta: `{ current_page, total_pages, total_count, per_page }`.
- Pagination defaults: page 1, per_page 20, max 100.
- Authentication: `Authorization: Bearer <JWT>` except public routes.
- Tenant: resolved from JWT scheme, `X-Tenant-Scheme`, or referer.

### REST endpoints

| Method | Path | Auth | Purpose | Success | Main errors |
|---|---|---|---|---|---|
| GET | `/health` | None | Root health | `200 {status:"ok"}` | — |
| GET | `/api/v1/health` | None | API health | `200 {status:"ok"}` | — |
| POST | `/api/v1/auth/login` | None | Login | `200 {token,user}` | `401`, `429` |
| POST | `/api/v1/speed_test` | None | Upload speed probe | `200 {received_bytes}` | — |
| GET | `/api/v1/assessments` | Assessor | List assessments | `200 {assessments,meta}` | `401`, `403` |
| POST | `/api/v1/assessments` | Assessor | Create assessment | `201 {assessment,...}` | `422` |
| GET | `/api/v1/assessments/:id` | Assessor | Get assessment + skills | `200 {assessment}` | `404` |
| PUT | `/api/v1/assessments/:id` | Assessor | Update assessment | `200 {assessment,...}` | `404`, `422` |
| DELETE | `/api/v1/assessments/:id` | Assessor | Delete assessment | `200 {message}` | **Bug:** success even when not deleted |
| GET | `/api/v1/assessments/:assessment_id/sessions` | Assessor | List sessions | `200 {sessions}` | `404` |
| POST | `/api/v1/assessments/:assessment_id/sessions` | Assessor | Create session | `201 {session,invite_url}` | `404`, `422` |
| GET | `/api/v1/sessions/:id` | Assessor | Session + assessment summary | `200 {session,assessment}` | `404` |
| POST | `/api/v1/sessions/:id/end_session` | Assessor | End session | `200 {session}` | `404`, `422` |
| GET | `/api/v1/sessions/:id/coverage` | Assessor | Coverage map | `200 {skills,discovered,updated_at}` | `404` |
| GET | `/api/v1/sessions/:id/transcript?from_turn=` | Assessor | Transcript | `200 {turns,total}` | `404` |
| GET | `/api/v1/sessions/:id/portfolio` | Assessor | Portfolio | `200 {portfolio}` or `202 {status:"generating"}` | `404` |
| POST | `/api/v1/sessions/:id/portfolio/regenerate` | Assessor | Retry failed portfolio | `200 {message,portfolio}` | `404`, `422` |
| GET | `/api/v1/sessions/:token/candidate` | Invite token | Candidate session info | `200 {session_id,role_title,time_limit_min,session_status}` | `404` |
| POST | `/api/v1/sessions/:token/audio_complete` | Invite token | Finalize after audio drain | `200 {ended:true,message}` | `404` |
| POST | `/api/v1/portfolio_skills/:id/override` | Assessor | Create/update override | `200/201 {override}` | `404`, `422` |
| GET | `/api/v1/skill_taxonomies?category=` | Assessor | List taxonomy | `200 {skill_taxonomies}` | `401/403` |
| GET | `/api/v1/skill_taxonomies/:skill_id` | Assessor | Get taxonomy skill | `200 {skill}` | `404` |
| GET | `/api/v1/vacancies` | Assessor | List vacancies | `200 {vacancies,meta}` | `401/403` |
| POST | `/api/v1/vacancies` | Assessor | Create vacancy | `201 {vacancy}` | `422` |
| GET | `/api/v1/vacancies/:id` | Assessor | Get vacancy + skills | `200 {vacancy}` | `404` |
| PUT | `/api/v1/vacancies/:id` | Assessor | Update vacancy | `200 {vacancy}` | `404`, `422` |
| DELETE | `/api/v1/vacancies/:id` | Assessor | Delete vacancy | `200 {message}` | `404` |
| POST | `/api/v1/portfolios/:id/fitgap` | Assessor | Request/cached fit/gap | `200 {report}` or `202 {status}` | `404`, `422` |
| POST | `/api/v1/portfolios/:id/regenerate_fitgap` | Assessor | Regenerate fit/gap | `202 {status,message}` | `404`, `422` |
| GET | `/api/v1/portfolios/:id/fitgap/:vacancy_id` | Assessor | Get fit/gap | `200 {report}` | `404` |
| GET | `/api/v1/portfolios/:id/export?format=` | Assessor | Export PDF/JSON | binary/JSON download | `404`, `422` |

### WebSocket endpoints

| Path | Auth | Direction | Messages |
|---|---|---|---|
| `/ws/sessions/:id/audio?token=<invite>` | Invite token or JWT | Bidirectional | Binary PCM / JSON control |
| `/ws/sessions/:id/coverage` | JWT header or `{type:"auth",token}` message | Server push | `coverage_update`, `session_status`, `error` |

**Audio WebSocket client → server:**

- Binary frames: 16 kHz mono Int16 PCM.
- `{ "type": "end_session" }`: candidate ends the interview.
- `{ "type": "debug_force_reconnect" }`: development-only Gemini reconnect test.
- `{ "type": "auth", "token": "..." }`: sent by the frontend after open, but the backend already authenticates from the query string/header.

**Audio WebSocket server → client:**

| Message | Meaning |
|---|---|
| `{type:"session_started",session_id}` | Gemini ready, interview active |
| `{type:"transcription",speaker,text,turn_number}` | New transcript turn |
| `{type:"speaker_changed",speaker:"ai" or "candidate"}` | Turn ownership changed |
| `{type:"preparing_to_end",reason}` | Audio should drain, then call `audio_complete` |
| `{type:"reconnecting"}` | Gemini/frontend reconnecting |
| `{type:"reconnected"}` | Reconnection succeeded |
| `{type:"session_ended",reason,message?}` | Session ended |
| `{type:"error",code,message,recoverable}` | Fatal or recoverable error |

**Coverage WebSocket server → client:**

```json
{
  "type": "coverage_update",
  "status": "active",
  "end_reason": null,
  "skills": [{ "id": 1, "skill_id": "SK-ENG-001", "skill_label": "...", "state": "partial", "probe_count": 2, "last_signal": "..." }],
  "discovered": []
}
```

```json
{ "type": "session_status", "status": "ended", "end_reason": "all_covered" }
```

### Notable response quirks

- `GET /sessions/:id` merges an `assessment` summary into the session response.
- `GET /sessions/:id/transcript?from_turn=N` returns only turns with `turn_number >= N`; `total` is the count after filtering, not the full transcript count.
- `GET /sessions/:id/portfolio` returns `202` when the portfolio is missing or generating.
- Failed portfolio responses are `200` with `{portfolio, error}` rather than an HTTP error.
- `POST /portfolios/:id/fitgap` returns a cached report even if the vacancy or overrides changed since generation.
- The web Axios interceptor tries to unwrap `response.data.data`, but no API endpoint returns that envelope. This is harmless but indicates contract drift.

---

---

[Back to specification index](../spec.md)
