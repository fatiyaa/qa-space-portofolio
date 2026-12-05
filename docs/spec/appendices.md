# Assumptions, appendices, and conclusion

> Part of the [AI Interview Platform specification](../spec.md).
> Scope: AS-01 to AS-08, environment variables, formulas, evidence index, commands, conclusion.
> Source: working tree, 2026-12-05. Status: static review.

## Assumptions made during analysis

| ID | Assumption | Reason | Confidence |
|---|---|---|---|
| AS-01 | The working tree is the intended current version. | Uncommitted changes are local; the task asks about the existing repository. | High |
| AS-02 | The original `docs/spec.md` was empty and was the requested output location. | File existed at 0 bytes before analysis; it is now the module index. | High |
| AS-03 | The brief is a quality-engineering brief, not a product PRD. | Its sections describe assessment, quality net, fixes, release, not features. | High |
| AS-04 | The candidate is expected to start interviews only through the invite URL. | No other candidate entry point exists. | High |
| AS-05 | Assessor users are provisioned outside this app (console/seed). | No signup API; seed instructions mint JWT via console. | High |
| AS-06 | `failed` is intended as a session state but is currently unused. | Enum exists; no writer. | Medium |
| AS-07 | Audio is intentionally not stored. | No audio storage table or blob; only transcript timing fields. | High |
| AS-08 | The brief's 3-5 day window and live defense are process constraints, not application requirements. | Not represented in code. | High |

---

## Appendices

### Environment variables

**API (`api/config/application.yml.sample`):**

| Variable | Required | Purpose |
|---|---|---|
| `SECRET_KEY_BASE` | Yes | JWT signing; must match token issuer |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD` | Yes | PostgreSQL connection |
| `GEMINI_API_KEY` | Yes | Gemini Live/REST auth |
| `GEMINI_LIVE_MODEL` | Recommended | Live audio model |
| `GEMINI_FLASH_MODEL` | Recommended | Coverage/fit-gap analysis model |
| `GEMINI_PRO_MODEL` | Recommended | Portfolio model |
| `REDIS_URL` | Yes | Sidekiq and pub/sub |
| `ALLOWED_ORIGINS` | Yes | CORS origins, comma-separated |
| `APP_BASE_URL` | Yes | Invite URL base; must be the web origin |
| `TOKEN_EXPIRATION_TIME` | Optional | JWT lifetime in seconds; default 259200 |
| `PROACTIVE_RECONNECT_AFTER` | Optional | Gemini proactive reconnect delay; default 510 |
| `PORT` | Optional | Puma port; default 3001 |
| `RAILS_MAX_THREADS`, `RAILS_MIN_THREADS`, `WEB_CONCURRENCY` | Optional | Puma sizing |

**Web (`web/.env.example`):**

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | Yes | REST base, e.g. `http://localhost:3001/api/v1` |
| `VITE_WS_BASE_URL` | Yes | WebSocket base, e.g. `ws://localhost:3001` |
| `VITE_DEV_TOKEN` | Dev only | Fallback JWT when localStorage is empty |
| `VITE_DEV_TENANT_ID` | Dev only | Display tenant ID |
| `VITE_DEV_TENANT_NAME` | Dev only | Display tenant name |
| `VITE_SPEED_TEST_PING_URL` | Optional | Custom ping endpoint |
| `VITE_SPEED_TEST_UPLOAD_URL` | Optional | Custom upload endpoint |
| `VITE_REQUIRE_CAMERA` | Optional | `"true"` to require camera |

### Key formulas and thresholds

| Item | Formula / value |
|---|---|
| Session duration | `ended_at - started_at` in seconds |
| Time remaining | `max(ceil((time_limit_min * 60 - elapsed_seconds) / 60), 0)` |
| Pacing | `ahead` ≥5 min/skill; `on_track` ≥3; `behind` ≥1.5; `critical` <1.5 |
| Priority | `not_yet` > `initiated` > `partial` > `covered` |
| Coverage gate | `partial`/`covered` require `probe_count >= 2` |
| Auto-end | all configured `covered` and no discovered `initiated` |
| Fit delta | `candidate_effective_level - expected_level` |
| Fit result | 0 match; >0 exceed; <0 gap; missing not_assessed |
| Internet | ≥8 Mbps down, ≥1 Mbps up, ≤300 ms ping |
| Audio | Capture 16 kHz mono Int16; playback 24 kHz Int16 |
| Grace period | 120 s browser absence; 60 s time-ceiling grace |
| Gemini retry | 3 attempts; 1/2/4 s backoff |
| Proactive reconnect | 510 s + random 0–29 s |
| Rate limits | Login 5/min/IP; candidate 30/min/IP |
| Pagination | page default 1; per_page default 20; max 100 |

### Evidence index

| Area | Primary files |
|---|---|
| Routes | `api/config/routes.rb` |
| Schema | `api/db/schema.rb`, `api/db/migrate/*` |
| Auth | `api/app/auth/authorize_api_request.rb`, `api/app/lib/json_web_token.rb`, `api/app/controllers/api/v1/authentication_controller.rb` |
| Tenancy | `api/app/middlewares/tenant_resolver_middleware.rb`, `api/app/models/concerns/tenant_scoped.rb`, `api/app/models/current.rb` |
| Assessment | `api/app/controllers/api/v1/assessments_controller.rb`, `api/app/models/assessment*.rb`, `api/app/services/assessments/system_prompt_compiler.rb` |
| Sessions | `api/app/controllers/api/v1/sessions_controller.rb`, `api/app/models/session.rb` |
| Audio/live | `api/app/channels/audio_websocket_middleware.rb`, `api/app/clients/gemini/live_client.rb`, `api/app/lib/audio_ring_buffer.rb` |
| Coverage | `api/app/services/coverage/*`, `api/app/workers/coverage_analyzer_worker.rb`, `api/app/channels/coverage_websocket_middleware.rb` |
| Portfolio | `api/app/services/portfolios/generator.rb`, `api/app/services/sessions/end_handler.rb`, `api/app/workers/portfolio_generator_worker.rb` |
| Fit/gap | `api/app/services/fit_gap/engine.rb`, `api/app/workers/fit_gap_generator_worker.rb`, `api/app/controllers/api/v1/portfolios_controller.rb` |
| Export | `api/app/services/exports/pdf_generator.rb` |
| Web UI | `web/src/pages/**`, `web/src/components/**`, `web/src/hooks/**`, `web/src/services/**`, `web/src/types/index.ts` |
| Config | `api/config/application.yml.sample`, `web/.env.example`, `api/k8s/*`, `web/vercel.json` |
| Brief | `asset/case-study-fullstack-sdet-brief.md` |

### Commands referenced by the repository

```bash
# API
bundle install
rails db:create
rails db:migrate
rails db:seed
bundle exec sidekiq -r ./config/environment.rb -C config/sidekiq.yml
bundle exec rails server            # port 3001

# Web
npm install
npm run dev                        # port 5173
npm run build                      # tsc + vite build
npm run preview
```

### Known documentation inconsistencies

- API README says the frontend lives in `../ai-interview-web`; the repository folder is `web/`.
- Web README says the backend default is `http://localhost:3000`; the API runs on `3001`.
- Web `.env.example` defaults to `localhost:3000`; the API README uses `3001`.
- Root README correctly says API `3001` and web `5173`.
- `APP_BASE_URL` is documented as the backend base URL but is used to build a frontend invite URL.

---

## Conclusion

The repository contains a functioning-looking, feature-rich AI interview platform with a clear domain model and substantial resilience work around the live audio path. The highest-risk areas are not the AI logic itself but the seams:

- tenant isolation on child resources,
- API-to-UI contract drift in fit/gap,
- misleading success/error states,
- invite URL configuration,
- lifecycle classification of session ends,
- missing validation for zero-skill assessments and empty vacancies,
- and the complete absence of the quality net the case-study brief is asking for.

The product requirement baseline is therefore incomplete: the implementation is the only source of truth, and several behaviours are ambiguous. Before release, the P1 findings in the [risk register](risk-register.md) should be treated as release blockers until each is fixed or explicitly risk-accepted with an owner and mitigation.

For test development, the [functional requirement modules](../spec.md#functional-requirement-modules) provide requirement IDs, [business rules](business-rules.md) provide the rule set, [error handling](error-handling.md) provides failure paths, and [test foundation](test-foundation.md) provides the first prioritised scenario set. Each requirement can be traced to a source file in the [evidence index](#evidence-index).

---

[Back to specification index](../spec.md)
