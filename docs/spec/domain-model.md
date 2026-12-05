# Domain model and route map

> Part of the [AI Interview Platform specification](../spec.md).
> Scope: entities, schema constraints, pages, routes.
> Source: working tree, 2026-12-05. Status: static review.

## Domain model

| Entity | Table | Key fields | Key constraints |
|---|---|---|---|
| Organization | `public.organizations` | `name`, `scheme`, `identifier`, `host`, `alias_hosts`, `config` | unique `scheme`; resolved by identifier/name/scheme/host/alias host |
| User | `ai_interview.users` | `email`, `password_digest`, `role` | unique case-insensitive email; roles `admin`, `user` |
| SkillTaxonomy | `ai_interview.skill_taxonomies` | `skill_id`, `skill_label`, `category`, scope, L1-L5 | unique `skill_id`; categories `engineering`, `soft_skills`, `product_process` |
| Assessment | `ai_interview.assessments` | `tenant_id`, `created_by`, `name`, `time_limit_min`, `language`, `system_prompt` | `time_limit_min ∈ {10,30,45,60,90}`; language `en`/`id` |
| AssessmentSkill | `ai_interview.assessment_skills` | assessment, skill identity, custom flag, scope, L1-L5, expected level, order | L1-L5 required; expected level 1-5 or null |
| Session | `ai_interview.sessions` | tenant, assessment, candidate, invite token, status, end reason, timestamps, resumption token | unique invite token; status enum; end reason enum |
| CoverageMap | `ai_interview.coverage_maps` | session, skill identity, discovered flag, state, probe count, signal | unique `(session_id, skill_label)`; state enum |
| TranscriptTurn | `ai_interview.transcript_turns` | session, turn number, speaker, text, audio offsets | unique `(session_id, turn_number)`; speaker `ai`/`candidate` |
| Portfolio | `ai_interview.portfolios` | session, candidate, generation status, generated time, error | one per session; status enum |
| PortfolioSkill | `ai_interview.portfolio_skills` | portfolio, skill identity, discovered flag, AI level, confidence, evidence, summary | AI level 1-5; confidence `high`/`medium`/`low` |
| AssessorOverride | `ai_interview.assessor_overrides` | portfolio skill, AI level, override level, notes, user, time | one per portfolio skill; both levels 1-5 |
| Vacancy | `ai_interview.vacancies` | tenant, creator, role title, culture, competency expectations | role title required |
| VacancySkill | `ai_interview.vacancy_skills` | vacancy, skill identity, expected level | expected level 1-5 |
| FitGapReport | `ai_interview.fit_gap_reports` | portfolio, vacancy, comparisons JSON, narratives, generated time | unique `(portfolio_id, vacancy_id)`; comparisons present |

## Page and route map

| UI path | Page | Access | Purpose |
|---|---|---|---|
| `/login` | `LoginPage` | Public | Email/password login |
| `/assessments` | `AssessmentListPage` | Protected | List assessments |
| `/assessments/new` | `AssessmentNewPage` | Protected | Create assessment |
| `/assessments/:id/edit` | `AssessmentEditPage` | Protected | Edit assessment |
| `/assessments/:id/invite` | `AssessmentInvitePage` | Protected | Invite candidates, list sessions, enter edit/monitor/results |
| `/assessments/:id/sessions/:sessionId/monitor` | `LiveMonitorPage` | Protected | Live coverage, transcript, end session |
| `/assessments/:id/sessions/:sessionId/portfolio` | `PortfolioPage` | Protected | Portfolio review, overrides, fit/gap selection, export |
| `/assessments/:id/sessions/:sessionId/transcript` | `TranscriptPage` | Protected | Full transcript and text download |
| `/assessments/:id/sessions/:sessionId/fitgap/:vacancyId` | `FitGapReportPage` | Protected | Fit/gap report and export |
| `/vacancies` | `VacancyListPage` | Protected | List vacancies |
| `/vacancies/new` | `VacancyNewPage` | Protected | Create vacancy |
| `/vacancies/:id/edit` | `VacancyEditPage` | Protected | Edit vacancy |
| `/interview/:token` | `InterviewPage` | Public with invite token | Candidate preflight and live interview |

There is no route for `SignupPage`, and the API has no `/signup` endpoint.

---

---

[Back to specification index](../spec.md)
