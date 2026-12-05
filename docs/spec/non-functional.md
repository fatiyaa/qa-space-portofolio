# Non-functional requirements

> Part of the [AI Interview Platform specification](../spec.md).
> Scope: security, reliability, performance, observability, compatibility, maintainability.
> Source: working tree, 2026-12-05. Status: static review.

## Security

| ID | Requirement / observed behaviour | Evidence | Assessment |
|---|---|---|---|
| NFR-SEC-01 | Passwords are hashed with bcrypt. | `has_secure_password` | Implemented |
| NFR-SEC-02 | JWTs are HS256-signed with `SECRET_KEY_BASE` and expire after 3 days by default. | `json_web_token.rb` | Implemented |
| NFR-SEC-03 | Role checks are enforced per controller for assessor routes. | `authorize_auth_token!` | Implemented |
| NFR-SEC-04 | Tenant isolation is enforced by `TenantScoped` on assessments, sessions, and vacancies. | `tenant_scoped.rb` | Partial: child resources are not all scoped |
| NFR-SEC-05 | Cross-tenant access is impossible by guessing IDs. | `Portfolio.find`, `PortfolioSkill` join, `FitGapReport` lookup | **Not met**; see R-01 |
| NFR-SEC-06 | Login is rate-limited to 5/minute/IP. | `rack_attack.rb` | Implemented |
| NFR-SEC-07 | Candidate endpoints are rate-limited to 30/minute/IP. | `rack_attack.rb` | Implemented |
| NFR-SEC-08 | WebSocket endpoints are rate-limited. | none | **Not implemented** |
| NFR-SEC-09 | CORS is restricted to configured origins. | `cors.rb` | Implemented, but `ALLOWED_ORIGINS` has no default and must be set |
| NFR-SEC-10 | HTTP security headers are set at the edge. | `web/vercel.json` | Implemented for Vercel deployments |
| NFR-SEC-11 | Candidate prompt injection is mitigated by untrusted-transcript demarcation and a secret signal token. | system prompt compiler, analyzer prompt | Implemented |
| NFR-SEC-12 | Password strength, account lockout, MFA, refresh tokens, and revocation exist. | none | **Not implemented** |
| NFR-SEC-13 | Assessor identity is validated against the database on each request. | JWT claims only | **Not implemented**; deleted/changed users remain valid until expiry |
| NFR-SEC-14 | Candidate invite links can be revoked or expired independently. | none | **Not implemented** |
| NFR-SEC-15 | Audio and transcript data handling is documented (retention, deletion, third-party processing). | none | **Not implemented** |
| NFR-SEC-16 | Error responses do not leak stack traces in production. | `exception_handler.rb` | Implemented |
| NFR-SEC-17 | Development errors include backtraces. | same | Implemented |

## Reliability and resilience

| ID | Requirement / observed behaviour | Evidence | Assessment |
|---|---|---|---|
| NFR-REL-01 | Gemini disconnects are retried up to 3 times with backoff. | `AudioWebSocketMiddleware` | Implemented |
| NFR-REL-02 | Gemini sessions resume using a resumption token. | `LiveClient`, middleware | Implemented |
| NFR-REL-03 | Proactive reconnect avoids the Gemini 10-minute hard limit. | `PROACTIVE_RECONNECT_AFTER=510` | Implemented |
| NFR-REL-04 | Browser reconnects are retried up to 3 times. | `useAudioWebSocket.ts` | Implemented |
| NFR-REL-05 | Browser refresh is tolerated for 120 seconds without ending the session. | `BROWSER_GRACE_PERIOD=120` | Implemented |
| NFR-REL-06 | Repeat end operations do not duplicate state: `EndHandler` and `audio_complete` are idempotent; repeated `end_session` returns `422`. | `EndHandler`, `sessions_controller.rb#end_session` | Implemented |
| NFR-REL-07 | Coverage analysis failure does not block the interview. | worker rescue | Implemented |
| NFR-REL-08 | Portfolio generation retries 3 times, then marks failed. | worker | Implemented |
| NFR-REL-09 | Fit/gap generation retries 2 times. | worker | Implemented, but no user-visible failure state |
| NFR-REL-10 | Database uniqueness prevents duplicate transcripts, coverage rows, portfolios, overrides, and reports. | schema indexes | Implemented |
| NFR-REL-11 | A session can be safely resumed by multiple concurrent clients. | no lock or single-connection rule | **Not met**; see R-07 |
| NFR-REL-12 | Workers are idempotent under duplicate delivery. | coverage/portfolio mostly; fit/gap unique upsert | Partial |
| NFR-REL-13 | System prompt generation failure does not block assessment creation. | async worker | Implemented |
| NFR-REL-14 | The API degrades gracefully when Redis is unavailable. | many rescues, but coverage WS subscription dies | Partial |
| NFR-REL-15 | The platform survives partial Gemini/Redis outages with a clear user status. | reconnect states and logs | Partial; coverage monitor may silently stop |

## Performance and capacity

| ID | Requirement / observed behaviour | Evidence | Assessment |
|---|---|---|---|
| NFR-PERF-01 | Coverage analysis runs asynchronously off the audio path. | Sidekiq queue `coverage` | Implemented |
| NFR-PERF-02 | Coverage injection is intended to stay under 50 ms. | `MapInjector` comment / timing log | Target only; not enforced |
| NFR-PERF-03 | Portfolio generation can take up to 3 minutes. | HTTP timeout 180 s, Sidekiq timeout 300 s | Implemented |
| NFR-PERF-04 | Puma is configured for long-lived WebSocket connections. | `puma.rb` persistent timeouts | Implemented |
| NFR-PERF-05 | One API pod is estimated to handle ~10 concurrent interviews. | `puma.rb` comment | Design estimate, not measured |
| NFR-PERF-06 | Deployment is one API pod and one Sidekiq pod per dedicated node. | k8s manifests | Implemented |
| NFR-PERF-07 | API pagination caps `per_page` at 100. | `ApplicationController#paginate` | Implemented |
| NFR-PERF-08 | Transcript and coverage endpoints paginate. | none | **Not implemented**: they return all rows |
| NFR-PERF-09 | The web virtualizes or limits long transcript lists. | last 10 in interview/monitor; full list on transcript page | Partial |
| NFR-PERF-10 | Audio buffering is bounded. | 60-second ring buffer | Implemented |

## Observability and operations

| ID | Requirement / observed behaviour | Evidence | Assessment |
|---|---|---|---|
| NFR-OBS-01 | Health endpoints exist and are used by Kubernetes probes. | routes, deployment | Implemented |
| NFR-OBS-02 | Important lifecycle events are logged with session IDs. | widespread `Rails.logger` calls | Implemented |
| NFR-OBS-03 | Errors are logged with class/message and partial backtrace. | middleware/services | Implemented |
| NFR-OBS-04 | Metrics, traces, dashboards, and alerting are configured. | none beyond OTEL env name | **Not implemented** |
| NFR-OBS-05 | Sidekiq exposes a health signal. | status file + probes | Implemented |
| NFR-OBS-06 | Failed background jobs are visible to assessors. | portfolio failed state; fit/gap none | Partial |
| NFR-OBS-07 | Logs avoid sensitive data. | No explicit policy; exception messages and development backtraces can include request/record details | **Ambiguous**: needs a logging/PII review |

## Compatibility, accessibility, and i18n

| ID | Requirement / observed behaviour | Evidence | Assessment |
|---|---|---|---|
| NFR-COMP-01 | Modern browser with `getUserMedia`, `AudioWorklet`, and WebSocket is required. | `README`, hooks | Implemented as a prerequisite |
| NFR-COMP-02 | Browser/OS compatibility is detected and enforced. | `HardwareCheck` | Detection only; always passes |
| NFR-COMP-03 | Minimum network: 8 Mbps down, 1 Mbps up, ≤300 ms ping. | `internetSpeedTest.ts` | Implemented |
| NFR-COMP-04 | The UI is usable on mobile widths. | Tailwind responsive classes are limited; max-width layouts | Partial, unverified |
| NFR-A11Y-01 | Interactive primitives use Radix UI. | `web/src/components/ui/` | Implemented |
| NFR-A11Y-02 | Keyboard navigation and screen-reader behaviour are tested. | no tests | **Not implemented** |
| NFR-I18N-01 | Interviews support English and Bahasa Indonesia. | `Assessment::SUPPORTED_LANGUAGES` | Implemented |
| NFR-I18N-02 | The assessor UI is localized. | no i18n layer | **Not implemented** (English only) |
| NFR-I18N-03 | Closing-phrase detection supports English and Indonesian. | `CLOSING_PHRASES` | Implemented |

## Maintainability

| ID | Requirement / observed behaviour | Evidence | Assessment |
|---|---|---|---|
| NFR-MAINT-01 | Automated tests exist. | no `spec/` or `test/` files | **Not implemented** |
| NFR-MAINT-02 | CI runs on every change. | no `.github/`, `.gitlab-ci.yml`, or other committed pipeline file | **No committed CI found**; an external pipeline cannot be verified from the repository |
| NFR-MAINT-03 | Linting/type checks run in CI. | `npm run build` runs `tsc`; RuboCop installed but no task/config | Partial |
| NFR-MAINT-04 | Setup is documented. | root, API, web READMEs | Implemented, with inconsistencies |
| NFR-MAINT-05 | The API contract is documented or schema-validated. | none | **Not implemented** |
| NFR-MAINT-06 | Feature work carries a spec, acceptance criteria, and design plan. | none in repo | **Not implemented** |
| NFR-MAINT-07 | Release tags, notes, and gated release status exist. | no tags, no release files | **Not implemented** |

---

---

[Back to specification index](../spec.md)
