# AI Interview Platform — Application Specification

**Document type:** Functional-requirement modular specification
**Primary reference:** `asset/case-study-fullstack-sdet-brief.md`
**Repository:** `D:\platform` (`api/` + `web/`)
**Analysis date:** 2026-12-05
**Analysis method:** Static review of the working tree
**Source status:** Not modified. Only documentation files changed.

---

## What this is

This is the entry point for a specification organised around functional requirements. Each functional requirement group has its own module. Cross-cutting concerns (business rules, states, contracts, quality, risks) are separate supporting modules.

The specification was derived from the actual implementation and the case-study brief. It is intended as the foundation for test design, acceptance criteria, and release decisions.

## Functional requirement modules

These are the primary modules. Each one owns a requirement prefix and can be read or changed independently.

| Requirement | Module | Scope | Main dependencies |
|---|---|---|---|
| [AUTH](spec/functional/AUTH-authentication-and-tenancy.md) | Authentication and tenancy | Login, JWT issuance, role checks, tenant resolution and scoping | tenancy |
| [ASMT](spec/functional/ASMT-assessment-management.md) | Assessment management | Assessment CRUD, nested skills, system-prompt compilation | AUTH, TAX |
| [TAX](spec/functional/TAX-skill-taxonomy.md) | Skill taxonomy | Read-only skill catalogue and anchors | AUTH |
| [VAC](spec/functional/VAC-vacancy-management.md) | Vacancy management | Vacancy CRUD and expected skill levels | AUTH, TAX |
| [INV](spec/functional/INV-invitation-and-session-lifecycle.md) | Invitation and session lifecycle | Invite token creation, session status, candidate entry | ASMT |
| [PRE](spec/functional/PRE-candidate-preflight.md) | Candidate preflight | Browser/network/microphone/audio checks | INV |
| [IV](spec/functional/IV-live-interview.md) | Live interview | Audio streaming, Gemini relay, transcript, reconnection | INV, PRE, ASMT |
| [COV](spec/functional/COV-coverage-tracking.md) | Coverage tracking | Per-turn skill coverage analysis, pacing, wrap-up | IV, ASMT |
| [END](spec/functional/END-session-termination.md) | Session termination | Manual, automatic, time-ceiling, and error end paths | IV, COV |
| [PORT](spec/functional/PORT-portfolio-generation-and-review.md) | Portfolio generation and review | Post-session portfolio, evidence, assessor overrides | END, ASMT |
| [FIT](spec/functional/FIT-fit-gap-analysis.md) | Fit/gap analysis | Portfolio-vs-vacancy comparison and narratives | PORT, VAC |
| [EXP](spec/functional/EXP-export.md) | Export | PDF and JSON export of results | PORT, FIT |
| [MON](spec/functional/MON-live-monitoring.md) | Live monitoring | Assessor coverage/transcript monitor during a session | IV, COV, AUTH |
| [OPS](spec/functional/OPS-operational-endpoints.md) | Operational endpoints | Health checks, speed test, rate limits, deployment probes | platform |

**Suggested dependency order:** AUTH → TAX → ASMT/VAC → INV → PRE → IV → COV → END → PORT → FIT/EXP. MON and OPS are cross-cutting observers or platform concerns.

## Supporting modules

| Module | Contents |
|---|---|
| [Overview and system context](spec/overview.md) | Purpose, scope, evidence rules, components, actors, permissions |
| [Domain model and route map](spec/domain-model.md) | Entities, schema constraints, pages, routes |
| [Business rules](spec/business-rules.md) | Cross-cutting invariants and constraints (BR-01 to BR-36) |
| [State machines](spec/state-machines.md) | Session, portfolio, coverage, fit/gap states |
| [API and WebSocket contracts](spec/api-contracts.md) | REST endpoints, WebSocket messages, shared conventions |
| [Non-functional requirements](spec/non-functional.md) | Security, reliability, performance, observability, compatibility, maintainability |
| [Error handling and edge states](spec/error-handling.md) | HTTP errors, failure matrix, client behaviour |
| [Comparison with the case-study brief](spec/brief-comparison.md) | Brief deliverables, quality-bar principles, discrepancies |
| [Risk register](spec/risk-register.md) | P1/P2/P3 findings and open ambiguities (R-01 to R-42, A-01 to A-15) |
| [Testability foundation](spec/test-foundation.md) | Test levels, priority scenarios, test data, environment (T-01 to T-32) |
| [Assumptions, appendices, and conclusion](spec/appendices.md) | Assumptions, environment variables, formulas, evidence index, commands |

## Reading paths

| Reader | Suggested order |
|---|---|
| New engineer | Overview → Domain model → AUTH → ASMT → TAX → VAC → INV → PRE → IV → COV → END → PORT → FIT → EXP → MON → OPS → Business rules → API |
| Test designer | All functional modules → Business rules → State machines → API → Error handling → Test foundation |
| Release reviewer | Brief comparison → Risk register → Non-functional → Error handling |
| Implementer fixing a defect | Owning functional module → Business rules → API → Risk register |
| Auditor / reviewer | Risk register → Brief comparison → Appendices (evidence index) |

## Conventions

### Requirement IDs and ownership

| Prefix | Meaning | Owning module |
|---|---|---|
| `AUTH` | Authentication and tenancy | [AUTH](spec/functional/AUTH-authentication-and-tenancy.md) |
| `ASMT` | Assessment configuration | [ASMT](spec/functional/ASMT-assessment-management.md) |
| `TAX` | Skill taxonomy | [TAX](spec/functional/TAX-skill-taxonomy.md) |
| `VAC` | Vacancy management | [VAC](spec/functional/VAC-vacancy-management.md) |
| `INV` | Invitation and session lifecycle | [INV](spec/functional/INV-invitation-and-session-lifecycle.md) |
| `PRE` | Candidate preflight and hardware check | [PRE](spec/functional/PRE-candidate-preflight.md) |
| `IV` | Live interview, audio, transcript | [IV](spec/functional/IV-live-interview.md) |
| `COV` | Coverage tracking | [COV](spec/functional/COV-coverage-tracking.md) |
| `END` | Session termination | [END](spec/functional/END-session-termination.md) |
| `PORT` | Portfolio generation and review | [PORT](spec/functional/PORT-portfolio-generation-and-review.md) |
| `FIT` | Fit/gap analysis | [FIT](spec/functional/FIT-fit-gap-analysis.md) |
| `EXP` | Export | [EXP](spec/functional/EXP-export.md) |
| `MON` | Live monitoring | [MON](spec/functional/MON-live-monitoring.md) |
| `OPS` | Operational endpoints and configuration | [OPS](spec/functional/OPS-operational-endpoints.md) |
| `BR` | Business rule | Business rules |
| `NFR` | Non-functional requirement | Non-functional requirements |
| `R` | Risk or gap | Risk register |
| `T` | Test scenario | Test foundation |
| `A` | Ambiguity | Risk register |
| `AS` | Analysis assumption | Appendices |

### Status values

| Status | Meaning |
|---|---|
| **Implemented** | Code path exists and is reachable from a documented route or UI flow |
| **Partially implemented** | Some layers exist, but the end-to-end behaviour is incomplete or has a known contract break |
| **Broken / inconsistent** | Code exists but contradicts another layer or returns misleading results |
| **Not implemented** | No supporting code found |
| **Brief-only** | Required by the case-study brief, not an application feature |
| **Unverified** | Requires runtime, external service, or browser hardware to prove |

### Evidence rule

Every requirement is derived from source code, configuration, or the case-study brief. "Implemented" means the code path exists in the working tree; it does not mean it has been executed successfully. Inferences are labelled **Derived**. Product intent that cannot be proven is listed as an ambiguity in the risk register.

### Severity language

The case-study brief defines one severity language. It is used identically in the risk register and in release decisions.

| Severity | Meaning |
|---|---|
| **P0 Blocker** | The objective cannot be achieved at all; no workaround. The main function is broken. |
| **P1 Major** | It looks like it works, but the data or logic is wrong underneath; or the objective is reachable only with a manual workaround. Any data-integrity issue is at least P1. |
| **P2 Minor** | It works and the data is correct, but there is a limited, non-blocking issue. |
| **P3 Cosmetic** | Purely visual or copy. No function or data impact. |

## Current status

| Area | Status |
|---|---|
| Application code | Present: Rails API, React web, WebSocket audio path, background jobs, portfolio/fit-gap flow |
| Automated tests | None found in the repository |
| Committed CI / workflow gate | None found in the repository |
| Release tag / release notes | None found (`git tag` is empty) |
| `/assessment` deliverables | Not present |
| Demonstration PRs | Cannot be verified from the local repository |
| Risk totals | 0 P0, 12 P1, 22 P2, 8 P3 |
| Evidence basis | Static review only; runtime verification outstanding |

## Maintaining this spec

1. Change the owning functional requirement module first; do not duplicate requirement tables across modules.
2. Put cross-cutting invariants in [Business rules](spec/business-rules.md), not in an FR module.
3. Put endpoint/message shapes in [API contracts](spec/api-contracts.md), not in an FR module.
4. Add or update a risk in [Risk register](spec/risk-register.md) when implementation and specification diverge.
5. Add or update a scenario in [Test foundation](spec/test-foundation.md) for every new P1 risk or changed critical path.
6. Add a new functional module only when a new stable requirement prefix is introduced; then update the module map and ID ownership table.
7. Keep cross-references as relative file links; do not reintroduce numeric section references.
