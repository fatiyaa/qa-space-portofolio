# Overview and system context

> Part of the [AI Interview Platform specification](../spec.md).
> Scope: purpose, evidence rules, components, actors, permissions.
> Source: working tree, 2026-12-05. Status: static review.

## Purpose, scope, and method

### Purpose

This document captures what the application currently does, what it validates, how it fails, and where it diverges from the case-study brief. It is written to be usable as the input for test design, acceptance criteria, and risk-based release decisions.

### Scope

In scope:

- Ruby on Rails 7 API in `api/`
- React 18 + TypeScript web app in `web/`
- REST and WebSocket contracts between them
- PostgreSQL persistence, Redis/Sidekiq background processing, Gemini Live/REST integration
- Operational configuration committed in the repository (Kubernetes, Docker, environment samples)

Out of scope:

- Runtime verification against a live database, Gemini account, or browser microphone
- The hosting platform that issues the original JWT (external)
- Any service not represented in this repository

### Evidence rules

- Every requirement below is derived from source code, configuration, or the case-study brief.
- "Implemented" means the code path exists in the working tree. It does **not** mean it has been executed successfully.
- Requirements marked "Not implemented" or "Missing" were not found anywhere in the repository.
- Inferences are explicitly labelled **Derived**.
- No feature has been invented. Where product intent is unclear, it is listed in the [risk register](risk-register.md) as an ambiguity.

### Workspace note

The working tree contains uncommitted local modifications in eight files (`.gitignore`, `api/Gemfile`, `api/Gemfile.lock`, `api/app/services/coverage/analyzer.rb`, `api/app/services/portfolios/generator.rb`, `api/k8s/configmap.yaml`, `web/.gitignore`, `web/src/utils/internetSpeedTest.ts`). This specification reflects the **working tree**, including:

- Default coverage-analysis model `gemini-3.5-flash-lite`
- Default portfolio model `gemini-3.6-flash`
- Upload threshold `1 Mbps` instead of `4 Mbps`
- `tzinfo-data` added for Windows

There are no git tags, no `.github/` directory, no `assessment/` directory, and no test files in the repository at the time of analysis.

### Status legend

| Status | Meaning |
|---|---|
| **Implemented** | Code path exists and is reachable from a documented route or UI flow |
| **Partially implemented** | Some layers exist, but the end-to-end behaviour is incomplete or has a known contract break |
| **Broken / inconsistent** | Code exists but contradicts another layer or returns misleading results |
| **Not implemented** | No supporting code found |
| **Brief-only** | Required by the case-study brief, not an application feature |
| **Unverified** | Requires runtime, external service, or browser hardware to prove |

---

## System overview

### Product summary

The platform runs AI-assisted voice interviews for skill assessment.

**Derived user journey:**

1. An authenticated assessor creates an assessment (role title, time limit, language, skills with L1-L5 anchors).
2. The assessor creates an interview session and shares an invite link with a candidate.
3. The candidate opens the link, passes a hardware/network check, and starts a live voice interview.
4. A Gemini Live model conducts the interview using a compiled system prompt. The browser streams 16 kHz PCM audio over WebSocket; the API relays audio to Gemini and relays 24 kHz PCM audio back.
5. After each candidate turn, a background coverage analyzer classifies which skills have been discussed and how deeply.
6. The interview ends manually, when all configured skills are covered, or at the time limit.
7. A background job generates a skill portfolio from the full transcript.
8. The assessor reviews the portfolio, may override AI levels, generates a fit/gap report against a vacancy, and exports PDF/JSON.
9. An assessor can monitor a live session's coverage and transcript.

### Components

| Component | Technology | Responsibility | Evidence |
|---|---|---|---|
| API | Ruby 3.3.2, Rails 7.0.8, API-only | REST, auth, tenancy, WebSocket proxies, business logic | `api/Gemfile`, `api/config/application.rb` |
| Web | React 18, TypeScript, Vite, Tailwind, Radix UI, Jotai, React Router 7 | Assessor console and candidate interview UI | `web/package.json`, `web/src/App.tsx` |
| Database | PostgreSQL, schema `ai_interview` + `public.organizations` | All persistent state | `api/config/database.yml`, `api/db/schema.rb` |
| Queue | Sidekiq + Redis | System prompt, coverage, portfolio, fit/gap jobs | `api/config/sidekiq.yml`, `api/app/workers/` |
| Pub/sub | Redis channel `coverage:<session_id>` | Live coverage and session-status push | `api/app/services/sessions/start_handler.rb`, `api/app/channels/coverage_websocket_middleware.rb` |
| Live AI | Gemini Live WebSocket | Real-time audio conversation, transcription, resumption | `api/app/clients/gemini/live_client.rb` |
| Batch AI | Gemini REST `generateContent` | Coverage analysis, portfolio generation, fit/gap narrative | `api/app/clients/gemini/http_client.rb` |
| PDF | Prawn + prawn-table | Portfolio and fit/gap export | `api/app/services/exports/pdf_generator.rb` |

### Actors and permissions

| Actor | Authentication | Capabilities | Evidence |
|---|---|---|---|
| Assessor / admin | JWT `Bearer` token with role `admin` or `assessor` | Assessments, sessions, coverage, transcript, portfolio, overrides, vacancies, fit/gap, export, monitoring | `api/app/auth/authorize_api_request.rb`, controllers |
| Candidate | Invite token in URL/query string, no account | View own session info, open audio WebSocket, receive transcript, end own interview | `api/app/controllers/api/v1/sessions_controller.rb`, `api/app/channels/audio_websocket_middleware.rb` |
| Background worker | Internal Sidekiq | Generate prompt, analyze coverage, generate portfolio, generate fit/gap | `api/app/workers/` |
| Tenant / organization | Resolved from JWT scheme, header, or referer | Data isolation boundary | `api/app/middlewares/tenant_resolver_middleware.rb` |

**Role facts:**

- `User::ROLES = %w[admin user]` (`api/app/models/user.rb`).
- Login succeeds only for `role == 'admin'` (`api/app/controllers/api/v1/authentication_controller.rb`).
- Assessor-protected endpoints accept JWT roles `admin` or `assessor` (`AuthorizeApiRequest::ASSESSOR_ROLES`).
- The candidate WebSocket does not role-check the invite token; it checks session ownership and status.
- The coverage WebSocket accepts any valid JWT whose `scheme` maps to a tenant, without an assessor role check (`api/app/channels/coverage_websocket_middleware.rb`).

---

[Back to specification index](../spec.md)
