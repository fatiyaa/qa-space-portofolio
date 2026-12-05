# AUTH — Authentication and tenancy

> Part of the [AI Interview Platform specification](../../spec.md).
> Requirement group: `AUTH`.
> Source: working tree, 2026-12-05. Status: static review.

## Requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| AUTH-01 | A user can log in with email and password at `POST /api/v1/auth/login`. Email comparison is case-insensitive. | `authentication_controller.rb#authenticate`, `user.rb#downcase_email` | Implemented, unverified |
| AUTH-02 | Login returns `401` for unknown email, wrong password, or a non-admin user. | `authentication_controller.rb#authenticate` | Implemented |
| AUTH-03 | Login returns `{ token, user: { id, email, role } }`; the token is an HS256 JWT containing `user_id`, `role`, `scheme`, and `exp`. | `JsonWebToken.encode`, `authentication_controller.rb` | Implemented |
| AUTH-04 | Token lifetime defaults to 3 days, overridable by `TOKEN_EXPIRATION_TIME`; JWT is signed with `SECRET_KEY_BASE`. | `api/app/lib/json_web_token.rb` | Implemented |
| AUTH-05 | Protected REST endpoints require `Authorization: Bearer <token>`. Missing/invalid tokens return `401`; insufficient role returns `403`. | `AuthorizeApiRequest`, `exception_handler.rb` | Implemented |
| AUTH-06 | Tenant is resolved in this order: JWT `scheme`, `X-Tenant-Scheme` header, referer host. | `tenant_resolver_middleware.rb#resolve_scheme` | Implemented |
| AUTH-07 | If no tenant resolves, protected endpoints return `403` with `Tenant not found...`. | `ApplicationController#require_tenant!` | Implemented |
| AUTH-08 | Models including `TenantScoped` automatically filter and assign by `Current.tenant_id`. | `api/app/models/concerns/tenant_scoped.rb` | Implemented |
| AUTH-09 | The web stores the token in `localStorage` under `auth_token`, attaches it to every request, and clears it on `401/403` before redirecting to `/login`. | `web/src/stores/authAtom.ts`, `web/src/services/api.ts` | Implemented |
| AUTH-10 | Logout clears the stored token and navigates to `/login`. | `AssessorLayout.tsx#handleLogout` | Implemented |
| AUTH-11 | Self-service signup exists in the web UI. | `SignupPage.tsx`, `authApi.signup` | **Broken**: no route in `App.tsx`; no API endpoint |
| AUTH-12 | Assessor identity is trusted from JWT claims without a database lookup. | `AuthorizeApiRequest#build_user_struct` | Implemented by design; risk noted |
| AUTH-13 | Login may choose the tenant via `X-Tenant-Scheme`; otherwise the API picks the first organization row. | `authentication_controller.rb#resolve_scheme` | Implemented; risk noted |

**Derived behaviour:** Passwords are hashed with bcrypt (`has_secure_password`), but no password-strength policy is enforced. Users are global, not tenant-scoped. The token's tenant claim is what binds an assessor to a tenant.

---

## Related modules

- [Functional requirements index](../../spec.md#functional-requirement-modules)
- [Business rules](../business-rules.md)
- [State machines](../state-machines.md)
- [API and WebSocket contracts](../api-contracts.md)
- [Risk register](../risk-register.md)
- [Test scenarios](../test-foundation.md)

[Back to specification index](../../spec.md)
