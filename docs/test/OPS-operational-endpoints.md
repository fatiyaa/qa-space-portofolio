# OPS — Operational endpoints test cases

> Source requirements: [`docs/spec/functional/OPS-operational-endpoints.md`](../spec/functional/OPS-operational-endpoints.md)
> Requirement range: `OPS-01` to `OPS-12`.
> Test IDs: `TC-OPS-001` to `TC-OPS-015`.

## Coverage notes

- Rate-limit cases need a clean per-IP counter; use a unique source IP or restart the throttle cache between runs.
- `OPS-04` says "candidate endpoints" without enumerating them. The test uses the documented candidate session-info endpoint and records the ambiguity.
- Kubernetes and web-header cases are static/manifest checks and HTTP header checks, not application logic.

---

## Test cases

| ID | Requirement | Title | Priority | Test Type | Preconditions | Test Data | Steps | Expected Result | Verdict | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-OPS-001 | OPS-01 | Root health endpoint is public | P0 | Positive | API running. | `GET /health` with no auth. | 1. Send the request. | `200 { "status": "ok" }`. | ✅ Passed | Postman passed (HTTP 200). |
| TC-OPS-002 | OPS-01 | API health endpoint is public | P0 | Positive | API running. | `GET /api/v1/health` with no auth. | 1. Send the request. | `200 { "status": "ok" }`. | ✅ Passed | Postman passed (HTTP 200). |
| TC-OPS-003 | OPS-02 | Speed test accepts any payload and returns received bytes | P1 | Positive | API running. | A 1,024-byte payload (and a non-JSON payload). | 1. Send `POST /api/v1/speed_test` with the payload.<br>2. Send a second request with a different payload. | Both return `200` with `received_bytes` equal to the received byte count (1,024 for the first); the payload is discarded. | ✅ Passed | Postman passed (HTTP 200). |
| TC-OPS-004 | OPS-03 | Login is limited to five requests per minute per IP | P0 | Boundary | Clean rate-limit state for the test IP. | Six login requests within 60 seconds. | 1. Send five `POST /api/v1/auth/login` requests.<br>2. Send the sixth. | The first five are processed normally (they may return 401 for bad credentials); the sixth returns `429`. |  | - |
| TC-OPS-005 | OPS-04 | Candidate endpoints are limited to thirty requests per minute | P1 | Boundary | Clean rate-limit state; valid invite token. | 31 requests to `GET /api/v1/sessions/:token/candidate`. | 1. Send 30 requests.<br>2. Send the 31st. | The first 30 are processed; the 31st returns `429`. |  | The requirement does not enumerate which paths count as "candidate endpoints". Record the paths covered by `rack_attack` (ambiguity A-OPS-04). |
| TC-OPS-006 | OPS-05 | Rate-limited response uses the documented body | P1 | Contract | Trigger any throttle. | A request that exceeds a limit. | 1. Inspect the `429` status and body. | Body is `{ "error": "Too many requests. Please try again later." }`. This intentionally differs from the standard `errors` envelope. |  | - |
| TC-OPS-007 | OPS-06 | CORS allows configured origins | P0 | Security | `ALLOWED_ORIGINS` contains the web origin. | `Origin: http://localhost:5173`; preflight `OPTIONS`. | 1. Send a CORS preflight from the allowed origin.<br>2. Send a normal request with that Origin. | Response includes `Access-Control-Allow-Origin` for the configured origin and permits the requested method/headers. | ❌ Failed | Postman: the request returned HTTP 200, but `Access-Control-Allow-Origin` for the allowed origin was missing. The CORS header was not applied. |
| TC-OPS-008 | OPS-06 | CORS rejects unconfigured origins | P1 | Security | `ALLOWED_ORIGINS` does not contain `https://evil.example`. | `Origin: https://evil.example`. | 1. Send a preflight and a normal request with the disallowed origin. | No permissive `Access-Control-Allow-Origin` is returned for the disallowed origin. | ❌ Failed | Postman: a disallowed origin received an `Access-Control-Allow-Origin` header. CORS is too permissive for unconfigured origins. |
| TC-OPS-009 | OPS-06 | CORS allows all documented methods and headers | P2 | Contract | Allowed origin. | Methods `GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD`; arbitrary request headers. | 1. Send preflight requests for each method and a custom header. | Each documented method and all headers are allowed for the allowed origin. | ✅ Passed | Postman passed (HTTP 200). |
| TC-OPS-010 | OPS-07 | API is API-only and tenant middleware runs before routing | P1 | Contract | API running. | A non-API HTML path; a protected API request with a tenant scheme. | 1. Request a non-API path (e.g., `/assessments`).<br>2. Send a protected API request and observe tenant resolution. | The app does not serve HTML MVC pages (API-only). Tenant resolution runs before API routing, so protected endpoints see the resolved tenant. | ✅ Passed | Postman passed (HTTP 404). |
| TC-OPS-011 | OPS-08 | WebSocket middleware runs before tenant resolution | P1 | Integration | Audio WebSocket reachable without a tenant header. | Valid invite token. | 1. Connect to the audio WebSocket with only the token. | WebSocket authentication succeeds; it is not blocked by tenant resolution. |  | - |
| TC-OPS-012 | OPS-09 | Kubernetes probes target /health | P1 | Other | Access to `k8s/deployment.yaml`. | Manifest. | 1. Inspect startup, readiness, and liveness probes. | Each probe calls `/health`. |  | - |
| TC-OPS-013 | OPS-10 | One API pod and one Sidekiq pod per node with anti-affinity | P2 | Other | Access to deployment manifests. | Manifests. | 1. Inspect replica counts and affinity rules. | One API pod and one Sidekiq pod per node; anti-affinity prevents co-location. |  | - |
| TC-OPS-014 | OPS-11 | Sidekiq readiness/liveness use a status file | P1 | Other | Access to Sidekiq initialization and `deploy-sidekiq.yaml`. | Manifests/initializer. | 1. Inspect the status-file write on startup and removal on shutdown.<br>2. Inspect probes. | Status file is created on startup and removed on shutdown; readiness/liveness probes check that file. |  | - |
| TC-OPS-015 | OPS-12 | Web deployment sets security headers and microphone permission | P1 | Security | Web deployment configuration (`web/vercel.json`) applied or inspectable. | None. | 1. Inspect the deployed response headers.<br>2. Inspect the permissions policy. | CSP, HSTS, frame denial, `X-Content-Type-Options: nosniff`, referrer policy, and microphone permission are configured as documented. |  | - |
