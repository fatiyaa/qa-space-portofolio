# PORT — Portfolio generation and review

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `PORT`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| PORT-01 | On session end, a portfolio record is created with status `pending`. | `EndHandler#create_portfolio` | Implemented |
| PORT-02 | `PortfolioGeneratorWorker` generates the portfolio asynchronously with retry 3; the queue is `portfolio`. | worker, `sidekiq.yml` | Implemented |
| PORT-03 | The generator uses the full transcript, configured skill definitions with anchors, the final coverage map, universal L1-L5 anchors, and Gemini. | `Portfolios::Generator#build_prompt` | Implemented |
| PORT-04 | Status transitions are `pending → generating → complete` or `failed`. | `Generator`, model enum | Implemented |
| PORT-05 | Each portfolio skill stores skill identity, discovered flag, AI level 1-5, confidence, up to 3 evidence quotes, and a competency summary. | `Generator#save_skills`, model | Implemented |
| PORT-06 | Generation validates that configured skills are all present in the AI response. | none | **Not implemented**; see R-09 |
| PORT-07 | Regeneration is idempotent: existing portfolio skills are destroyed before re-creation. | `save_skills` | Implemented |
| PORT-08 | If generation raises, status becomes `failed` with the error message. | `Generator#call` rescue | Implemented |
| PORT-09 | If retries are exhausted, status becomes `failed` with a retry message. | `portfolio_generator_worker.rb#sidekiq_retries_exhausted` | Implemented |
| PORT-10 | `GET /api/v1/sessions/:id/portfolio` returns `202 {status:"generating"}` when absent or generating; `200` with the portfolio when complete or failed. | `portfolios_controller.rb#show` | Implemented |
| PORT-11 | A failed portfolio can be regenerated; other statuses cannot. | `#regenerate` | Implemented |
| PORT-12 | The portfolio UI polls every 5 seconds while generating. | `PortfolioPage.tsx` | Implemented |
| PORT-13 | The portfolio UI displays configured and discovered skills, level, confidence, evidence, summary, and low-confidence callout. | `SkillPortfolioCard.tsx` | Implemented |
| PORT-14 | The portfolio UI exposes a Retry button when generation failed. | `PortfolioPage.tsx` | Implemented |
| PORT-15 | The portfolio UI exposes Transcript, PDF, JSON, and Fit/Gap controls. | `PortfolioPage.tsx` | Implemented |
| PORT-16 | An assessor can override the AI level with a 1-5 level and optional notes, creating or updating one override per skill. | `portfolio_skills_controller.rb#override`, `OverridePanel.tsx` | Implemented |
| PORT-17 | Saving an override records the assessor user ID and timestamp. | `portfolio_skills_controller.rb` | Implemented |
| PORT-18 | Saving an override invalidates and regenerates all fit/gap reports for that portfolio. | `regenerate_stale_fitgap_reports` | Implemented |
| PORT-19 | Portfolio generation is blocked or flagged if the transcript is empty. | none | **Not implemented** |

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
