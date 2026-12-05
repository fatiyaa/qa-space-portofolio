# Risk register

> Part of the [AI Interview Platform specification](../spec.md).
> Findings: R-01 to R-42, A-01 to A-15.
> Source: working tree, 2026-12-05. Status: static review.

## Risk register: gaps, ambiguities, and inconsistencies

### Severity summary

- **P0 Blocker:** none found in static review.
- **P1 Major:** 12 findings.
- **P2 Minor:** 22 findings.
- **P3 Cosmetic:** 8 findings.

No P0 is claimed because the main candidate and assessor flows are present. Runtime testing is still required before asserting that no blocker exists.

### P1 findings (ranked)

| ID | Finding | Category | Impact | Evidence | Status |
|---|---|---|---|---|---|
| R-01 | **Cross-tenant access through unscoped child resources and login tenant selection.** Portfolio, portfolio-skill, override, and fit/gap lookups use `find`/`joins` without tenant scope; child models do not include `TenantScoped`. Login also lets an admin choose any tenant via `X-Tenant-Scheme`. | Built wrong / security | An authenticated assessor could read or alter another tenant's portfolio, override levels, or export data by guessing IDs. | `authentication_controller.rb#resolve_scheme`; `portfolios_controller.rb#set_portfolio`, `#fitgap`, `#export`; `portfolio_skills_controller.rb#set_portfolio_skill` | Open |
| R-02 | **Assessment deletion lies.** `dependent: :restrict_with_error` blocks deletion when sessions exist, but the controller always returns `{message:"Assessment deleted"}`. | Built wrong / data integrity | An assessor believes an assessment was deleted while it remains. Repeated attempts and audits become unreliable. | `assessment.rb`; `assessments_controller.rb#destroy` | Open |
| R-03 | **Fit/gap UI contract break.** API returns `expected_level`; web reads `required_level`. API never returns `is_override`; web checks it. | Built wrong / data presentation | The "Required" column is blank for every skill, and human overrides are not marked, making the report misleading. | `fit_gap/engine.rb`; `web/src/types/index.ts`; `ComparisonTable.tsx` | Open |
| R-04 | **Default invite URL points at the API, not the web app.** `APP_BASE_URL` is documented as `http://localhost:3001`; `invite_url` appends `/interview/:token`, but that route exists only in the Vite app. | Built wrong / configuration | The primary invite workflow fails by default; the candidate lands on an API 404. | `session.rb#invite_url`; `api/README.md`; `web/src/App.tsx` | Open |
| R-05 | **Assessments can be created with zero skills via API.** No backend presence/uniqueness validation; the UI check is bypassable. | Missing validation | `all_covered?` returns false for an empty configured set, so the interview can never auto-end and relies on manual/time-ceiling termination. | `assessment.rb`; `MapInjector#all_covered?`; `StartHandler` | Open |
| R-06 | **Time-limit expiry is recorded as `manual_candidate`.** The client timer calls the generic `end_session` WebSocket message; the backend maps it to `manual_candidate`. | Built wrong / data integrity | End-reason analytics and any quality metric based on `time_ceiling` are wrong. | `InterviewTimer.tsx`; `InterviewPage.tsx#endInterview`; `audio_websocket_middleware.rb#handle_browser_message` | Open |
| R-07 | **No single-connection enforcement per invite token.** Multiple devices can open the same audio WebSocket; each gets independent connection state, and turn numbers collide. | Built wrong / concurrency | Two Gemini conversations on one session; transcript uniqueness errors; inconsistent coverage; possible duplicate portfolios. | `audio_websocket_middleware.rb#authenticate_and_load`; `ConnectionState`; `save_transcript_turn` rescue | Open |
| R-08 | **Stale fit/gap reports after vacancy changes.** `fitgap` returns any cached report; vacancy update/delete does not invalidate reports. | Built wrong / data integrity | A report may compare a candidate against old requirements while appearing current. | `portfolios_controller.rb#fitgap`; `vacancies_controller.rb#update` | Open |
| R-09 | **Portfolio can be marked complete while missing configured skills.** The generator saves whatever the model returns and does not reconcile against the configured list. | Built wrong / data integrity | An incomplete portfolio looks authoritative; downstream fit/gap results may be wrong. | `portfolios/generator.rb#save_skills` | Open |
| R-10 | **No automated tests, committed CI, workflow gate, or release gate.** | Process / delivery | Regressions are undetected; the brief's central objective is not yet met; a release cannot be evidence-backed. | no test files, no committed CI config, no tags, no `assessment/` | Open |
| R-11 | **Candidate end request is racy.** The UI sends `end_session` and immediately calls `disconnect()`; if the frame is not flushed, the backend does not end the session. | Reliability / data integrity | Candidate believes the interview ended; backend later ends as `error` after the 120-second grace, mislabeling the session. | `InterviewPage.tsx#endInterview` | Open |
| R-41 | **Duplicate skill labels are allowed but break session start.** Assessment skills and vacancy skills have no uniqueness rule; coverage maps have a unique `(session_id, skill_label)` index. `StartHandler` uses `create!` inside a transaction, so a duplicated label rolls back activation and closes the WebSocket. Vacancy fit/gap also collapses duplicate labels via `index_by(&:skill_label)`. | Built wrong / data integrity | An assessment containing the same skill twice cannot start an interview; duplicate vacancy skills silently disappear from the report. | `assessment_skill.rb`; `coverage_maps` unique index; `StartHandler`; `FitGap::Engine#build_skill_comparisons` | Open |

### P2 findings

| ID | Finding | Category | Impact | Evidence | Status |
|---|---|---|---|---|---|
| R-12 | **Signup is dead code.** `SignupPage` has no route; `authApi.signup` targets `/signup`, which does not exist. | Incomplete feature | Users cannot self-register; the page is unreachable. | `App.tsx`, `SignupPage.tsx`, `auth.ts`, `routes.rb` | Open |
| R-13 | **Coverage WebSocket authorization is too broad.** Any valid JWT mapped to a tenant can subscribe to any session's coverage in that tenant; no assessor role or ownership check. | Security | A non-assessor user token could observe interview progress and transcript signals. | `coverage_websocket_middleware.rb#authenticate_assessor` | Open |
| R-14 | **Language is not editable.** The edit page neither loads nor sends `language`; the API accepts it. | Incomplete feature | An assessment's language cannot be changed after creation through the UI. | `AssessmentEditPage.tsx` | Open |
| R-15 | **Taxonomy provenance is lost.** Selecting a taxonomy skill drops `skill_id` and `scope_exclude`. | Built wrong / data integrity | The system prompt loses "what does not count", and fit/gap matching falls back to labels; renaming breaks linkage. | `SkillPicker.tsx`, `handleSelect` | Open |
| R-16 | **Ending a pending session generates a portfolio.** No state guard; the generator receives an empty transcript. | Missing validation | Wasted AI calls; misleading results for a never-run interview. | `sessions_controller.rb#end_session`; `EndHandler` | Open |
| R-17 | **`failed` session status is never used.** UIs infer failure from `end_reason == "error"`. | Inconsistent model | Status semantics are split across fields; consumers may disagree. | `session.rb`, all status writers | Open |
| R-18 | **No account lifecycle security.** No password policy, no signup API, no refresh, no revocation, and JWT claims are trusted without DB lookup. | Security | Compromised/deleted users remain valid until token expiry; weak passwords allowed if users are created externally. | `user.rb`, `authorize_api_request.rb` | Open |
| R-19 | **Speed test is unauthenticated and unthrottled.** It accepts arbitrary bodies and only reports content length. | Security / abuse | Can be used for request flooding or bandwidth abuse; not covered by Rack::Attack. | `routes.rb#speed_test` | Open |
| R-20 | **Setup defaults are inconsistent.** API/WS base defaults to port 3000 while the server and docs use 3001; web README says backend 3000; API README says frontend folder `../ai-interview-web`; CORS requires `ALLOWED_ORIGINS` with no default. | Configuration | A fresh clone fails or connects to the wrong host unless several docs are reconciled manually. | `web/src/services/api.ts`, `web/.env.example`, `api/README.md`, `web/README.md`, `cors.rb` | Open |
| R-21 | **Pagination is not exposed in the UI.** Assessment and vacancy lists request page 1 only and show no paging controls. | Functional limitation | Users with more than 20 records cannot reach older records through the UI. | `AssessmentListPage.tsx`, `VacancyListPage.tsx`, API pagination | Open |
| R-22 | **Silent client-side failures.** Several loaders swallow errors and render empty states (invite, edit, portfolio, candidate info). | Error handling | Users cannot distinguish "no data" from "request failed". | `AssessmentInvitePage.tsx`, `AssessmentEditPage.tsx`, `PortfolioPage.tsx`, `InterviewPage.tsx` | Open |
| R-23 | **Fit/gap failure has no terminal state.** The worker retries then logs; the UI polls indefinitely and shows no error. | Reliability / UX | Users wait forever for a report that will never arrive. | `fit_gap_generator_worker.rb`, `FitGapReportPage.tsx` | Open |
| R-24 | **Override regeneration deletes reports before the replacement exists.** If the worker fails, the previous report is lost. | Reliability / data integrity | Assessors lose the last known report during a failed regeneration. | `portfolio_skills_controller.rb#regenerate_stale_fitgap_reports` | Open |
| R-25 | **Empty vacancy makes fit/gap fail.** `skill_comparisons: []` fails `presence: true`; the UI allows saving a vacancy with no skills. | Missing validation | Fit/gap never completes for that vacancy; no user-facing error. | `fit_gap_report.rb`, `VacancyNewPage.tsx` | Open |
| R-26 | **Compatibility check is cosmetic.** OS/browser detection always marks passed; no supported-browser policy exists. | Compatibility | Unsupported browsers can start the interview and fail later at audio worklet/permission boundaries. | `HardwareCheck.tsx` | Open |
| R-27 | **Audio capture start failure is swallowed.** `startInterview` does not await or handle capture errors. | Error handling | Candidate can reach the active interview screen with no microphone input. | `InterviewPage.tsx#startInterview`, `useAudioCapture.ts` | Open |
| R-28 | **Server-side time warnings depend on transcript events.** Silent candidates do not trigger checks until the next turn; client and server clocks can diverge. | Reliability | Warnings may be late; server ceiling may fire after the client thinks the interview ended. | `check_time_ceiling` call sites | Open |
| R-29 | **No privacy/retention policy for transcripts, coverage, or audio sent to Gemini.** | Compliance | Unknown retention and deletion behaviour; candidate data may persist indefinitely. | no policy/docs | Open |
| R-30 | **Product/company naming appears in UI and code.** The brief forbids naming the company/product/client in the public repo. | Confidentiality | A public submission could breach the brief's hard rule. | `AssessorLayout.tsx` ("Rakamin AI Interview"), README/config references | Open |
| R-31 | **Fit/gap `not_assessed`/override metadata are not surfaced consistently.** `is_override` is never set; `confidence` is not rendered. | Incomplete feature | Assessors cannot tell which levels were human-reviewed. | engine JSON vs web types | Open |
| R-40 | **Audio replay after reconnection is claimed but not wired.** `AudioRingBuffer` is defined and documented, but no production code instantiates it; the middleware comments claim audio is buffered for replay. | Reliability / documentation mismatch | Audio spoken during a Gemini reconnection gap is not replayed from the API buffer. | `audio_ring_buffer.rb` (no references), `audio_websocket_middleware.rb` comments | Open |
| R-42 | **Assessment expected level is collected but unused.** The assessment UI and API store `expected_level` per skill, but the system prompt compiler ignores it and fit/gap uses only vacancy expectations. | Missing business rule / misleading configuration | Assessors set an expectation that has no effect on the interview or fit/gap result. | `assessment_skill.rb`, `assessments_controller.rb`, `system_prompt_compiler.rb`, `FitGap::Engine` | Open |

### P3 findings

| ID | Finding | Category | Impact | Evidence | Status |
|---|---|---|---|---|---|
| R-32 | **API envelope mismatch.** The web unwraps `response.data.data`, but the API never wraps responses. | Contract drift | No current impact, but a future wrapper would double-unwrap. | `web/src/services/api.ts` | Open |
| R-33 | **Skill ID display is wrong.** `SkillCard` formats `SK-${skill_id}` even though taxonomy IDs already look like `SK-ENG-001`, and the type says number while the API returns a string. | Cosmetic / type | Incorrect or hidden skill code. | `SkillCard.tsx`, `types/index.ts` | Open |
| R-34 | **Session numbering is reversed on the invite page.** It renders `sessions.length - i`, so the newest session gets the lowest number. | Cosmetic | Confusing candidate numbering. | `AssessmentInvitePage.tsx` | Open |
| R-35 | **Rate-limit error shape and message differ.** The login page shows "Invalid email or password" for every failure, including `429`. | Error handling | Users cannot tell throttling from bad credentials. | `rack_attack.rb`, `LoginPage.tsx` | Open |
| R-36 | **Invalid/expired candidate link shows "Interview Complete".** | Error handling | Candidate gets the wrong terminal message. | `InterviewPage.tsx` | Open |
| R-37 | **Dev token fallback survives logout after refresh.** `getStoredToken` falls back to `VITE_DEV_TOKEN` when storage is empty. | Dev-only security | Refresh after logout restores the dev token. | `authAtom.ts` | Open |
| R-38 | **Error sessions have no Results button.** The invite page only links non-error ended sessions to results, although a portfolio exists. | UX | Assessors cannot reach a failed session's portfolio through the UI. | `AssessmentInvitePage.tsx` | Open |
| R-39 | **No delete controls for assessments or vacancies in the UI**, although the API supports delete. | UX gap | Users must call the API to delete. | list/edit pages | Open |

### Ambiguities and missing specifications

| ID | Ambiguity | Why it matters | Current implementation |
|---|---|---|---|
| A-01 | Is self-service signup a product feature? | Signup page exists but no route/API; either remove it or implement it. | Dead code |
| A-02 | Is the candidate allowed to end early? | If yes, how should the end reason and portfolio behave? | Allowed; recorded as `manual_candidate` |
| A-03 | Is the time limit a hard client stop or a soft server grace? | Client stops at limit; server allows +60 s. | Both, inconsistently |
| A-04 | Should an assessment be deletable when sessions exist? | Current behaviour silently refuses. | Refused but reported as success |
| A-05 | Should assessors be limited to a tenant at login? | Current login allows scheme selection. | Any scheme header accepted |
| A-06 | What happens when Gemini returns fewer skills than configured? | Portfolio may be incomplete but marked complete. | No reconciliation |
| A-07 | Should vacancy edits invalidate reports? | Reports may be stale. | No invalidation |
| A-08 | Is a fit/gap report an immutable snapshot or a live view? | Determines caching/regeneration rules. | Snapshot cached indefinitely |
| A-09 | Is coverage a strict gate or advisory? | Auto-end and prompt behaviour depend on it. | Strict for auto-end |
| A-10 | Are discovered skills required to reach `covered`? | `all_covered?` only blocks `initiated`, not `partial`. | Only `initiated` blocks |
| A-11 | What is the supported browser/device matrix? | No enforcement exists. | Not defined |
| A-12 | What are the data retention and deletion rules? | No policy exists. | Not defined |
| A-13 | Is `failed` a real session state or only a portfolio state? | Enum exists but is unused for sessions. | Unused |
| A-14 | Should exports include a fit/gap when `vacancy_id` is invalid? | Current code silently omits it. | Silent omission |
| A-15 | Who owns a fit/gap failure? | No owner, no alert, no status. | Nobody |

---

---

[Back to specification index](../spec.md)
