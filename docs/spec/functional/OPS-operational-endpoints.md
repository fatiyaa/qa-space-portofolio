# OPS — Operational endpoints

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `OPS`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| OPS-01 | `GET /health` and `GET /api/v1/health` return `200 {status:"ok"}` without auth. | `routes.rb`, k8s probes | Implemented |
| OPS-02 | `POST /api/v1/speed_test` accepts any payload, discards it, and returns received byte count. | `routes.rb` | Implemented |
| OPS-03 | Login is rate-limited to 5 requests/minute per IP. | `rack_attack.rb` | Implemented |
| OPS-04 | Candidate endpoints are rate-limited to 30 requests/minute per IP. | `rack_attack.rb` | Implemented |
| OPS-05 | Rate-limited responses return `429` with `{error: "Too many requests..."}`. | `rack_attack.rb` | Implemented; shape differs from other errors |
| OPS-06 | CORS allows origins from `ALLOWED_ORIGINS`, all headers, and methods GET/POST/PUT/PATCH/DELETE/OPTIONS/HEAD. | `cors.rb` | Implemented |
| OPS-07 | The API is API-only and mounts tenant resolution middleware before routing. | `application.rb` | Implemented |
| OPS-08 | WebSocket middlewares are mounted before tenant resolution. | `initializers/websocket.rb` | Implemented |
| OPS-09 | Kubernetes defines startup/readiness/liveness probes against `/health`. | `k8s/deployment.yaml` | Implemented |
| OPS-10 | Kubernetes defines one API pod and one Sidekiq pod per node with anti-affinity. | deployment files | Implemented |
| OPS-11 | Sidekiq readiness/liveness use a status file written on startup and removed on shutdown. | `sidekiq.rb`, `deploy-sidekiq.yaml` | Implemented |
| OPS-12 | The web deployment sets CSP, HSTS, frame denial, nosniff, referrer policy, and microphone permission. | `web/vercel.json` | Implemented |

---

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
