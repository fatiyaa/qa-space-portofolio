# Comparison with the case-study brief

> Part of the [AI Interview Platform specification](../spec.md).
> Scope: brief deliverables, quality-bar principles, discrepancies.
> Source: working tree, 2026-12-05. Status: static review.

## What the brief actually requires

The brief is a quality-engineering case study, not a product requirements document. It requires the candidate to:

1. Assess the platform and produce a severity-ranked risk list (`/assessment/01-audit.md`).
2. Build a quality net: workflow gate + automated tests/CI.
3. Fix P0/P1 defects with a visible red-to-green history.
4. Tag and gate a release, with release notes and a ship/block decision (`/assessment/03-release-decision.md`).
5. Demonstrate two PRs: one blocked by the gate, one passed.
6. Discuss the work in a live defense.

The brief does **not** define interview-product features such as assessments, coverage, portfolios, or fit/gap. Those functional requirements were derived from the implementation in the [functional requirement modules](../spec.md#functional-requirement-modules).

## Brief deliverable status

| Brief requirement | Expected artifact / behaviour | Current evidence | Status |
|---|---|---|---|
| Assessment of the platform | `/assessment/01-audit.md` with severity, impact, repro, ranked, spec-vs-build distinction | No `/assessment` directory | **Not started** |
| Quality net | Workflow gate + automated checks committed | No tests, no CI config, no PR template | **Not implemented** |
| Definition of Ready enforcement | A change cannot proceed without linked spec, acceptance criteria, design plan | No gate, no template, no policy file | **Not implemented** |
| Definition of Done enforcement | Feature is not done without evidence and traceability | No Definition of Done, no traceability matrix | **Not implemented** |
| CI red on real issues | Pipeline goes red automatically on defects | No committed pipeline configuration | **Not implemented** |
| Block missing test | Gate rejects a change with no test | No gate | **Not implemented** |
| Block missing spec/AC | Gate rejects a change with no linked inputs | No gate | **Not implemented** |
| Block critical regression | Gate rejects a regression on a critical path | No regression suite | **Not implemented** |
| Risk-carrying coverage | Tests target data integrity and critical paths | None | **Not implemented** |
| Quality-system README | How to run and extend the net | No such README | **Not implemented** |
| Two demonstration PRs | One blocked, one passed, visible | No PRs in local repository; cannot verify remote | **Not verifiable locally** |
| Red-to-green history | Failing run before fix, passing after | No tests or CI runs | **Not implemented** |
| Release tag | e.g. `v1.0.0` | `git tag` returns none | **Not implemented** |
| Release notes | What the version claims to deliver | No `RELEASE_NOTES.md` / `CHANGELOG.md` | **Not implemented** |
| Release-gating CI | Tag-triggered status: releasable/blocked | No committed pipeline configuration | **Not implemented** |
| Release decision | What the gate checked, found, recommendation, risk owner | No `/assessment/03-release-decision.md` | **Not started** |
| Repo context handling | Notes, tickets, requests, release notes reviewed | Only README files and the brief exist | **No additional context found** |
| Severity language | P0-P3 per the brief | Not used in repository | **Not implemented** |
| Confidentiality | No company/client/product naming | App UI and deployment configuration contain a company/product name | **Potential breach**; see R-30 |

## Quality-bar principles vs the repository

| Brief principle | What the brief asks for | Repository evidence | Status |
|---|---|---|---|
| Work needs inputs | Spec/PRD, acceptance criteria or test scenarios, and a design plan must exist and be linked | No spec, acceptance criteria, design plan, or traceability matrix | **Not met** |
| Correctness is data and outcome | Verify what is persisted and computed, not only what is rendered | Multiple data-integrity issues found (R-02, R-03, R-06, R-08, R-09, R-41) | **At risk** |
| One severity language | Use P0-P3 consistently in audit and release decisions | No audit or release decision exists yet | **Not used** |
| Honesty beats green | Disclose known risks with mitigation and owner; prefer a justified block | No release decision or risk acceptance exists | **Not assessable** |
| Green is earned | Fix defects rather than weaken checks | No checks exist to fix or weaken | **Not applicable yet** |

## Confirmed brief-aligned behaviour

- The repository is a two-service platform (`api/` + `web/`) as described.
- The services run together over REST and WebSocket as described.
- Setup instructions exist for both services, though with inconsistencies.
- The platform is realistic and imperfect; multiple data-integrity and contract issues were found, matching the brief's premise.
- The codebase is small enough to assess but non-trivial (188 tracked files across API and web).

## Key discrepancy: no source of truth for product behaviour

There is no PRD, no acceptance criteria, no design plan, and no traceability matrix in the repository. This means:

- The interview product's intended behaviour cannot be verified against a written specification.
- Several requirements above are "implemented behaviour", not "approved requirements".
- The brief's central quality-bar item (work needs inputs) is itself unmet by the repository.
- Test cases derived from this document test **current behaviour**, not necessarily **intended behaviour**. Where intent is unclear, this document marks it as an ambiguity.

---

---

[Back to specification index](../spec.md)
