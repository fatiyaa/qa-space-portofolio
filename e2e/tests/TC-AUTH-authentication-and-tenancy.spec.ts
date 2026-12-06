import { expect, test } from "@playwright/test";
import { ApiClient, api } from "../lib/api";
import { readApiSetting } from "../lib/api-config";
import { API_URL } from "../lib/env";
import { createAssessment, uniqueName } from "../lib/factories";
import { fixtures } from "../lib/fixtures";
import { decodePayload, mintToken } from "../lib/jwt";

let loginCounter = 0;

async function login(
  request: any,
  email: string,
  password: string,
  headers: Record<string, string> = {},
) {
  // Rack::Attack throttles login to 5/minute per IP; use a distinct forwarded
  // address per call so the regression suite exercises login, not the throttle.
  loginCounter += 1;
  return request.post(`${API_URL}/auth/login`, {
    data: { email, password },
    headers: {
      "X-Forwarded-For": `10.10.${Math.floor(loginCounter / 250)}.${loginCounter % 250}`,
      ...headers,
    },
  });
}

test.describe("AUTH — authentication and tenancy verdicts", () => {
  test("TC-AUTH-001 login succeeds with valid admin credentials", async ({
    request,
  }) => {
    const response = await login(request, "admin@example.com", "admin123");
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(json.token).toBeTruthy();
    expect(json.user).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        email: "admin@example.com",
        role: "admin",
      }),
    );
    expect(json.user.password_digest).toBeUndefined();
    expect(json.data).toBeUndefined();
  });

  test("TC-AUTH-002 login treats email as case-insensitive", async ({
    request,
  }) => {
    const lower = await (await login(request, "admin@example.com", "admin123")).json();
    const upper = await (
      await login(request, "ADMIN@EXAMPLE.COM", "admin123")
    ).json();
    expect(upper.user.id).toBe(lower.user.id);
  });

  test("TC-AUTH-003 login rejects an unknown email", async ({ request }) => {
    const response = await login(request, "nobody@acme.test", "Password123!");
    expect(response.status()).toBe(401);
    const json = await response.json();
    expect(json.errors[0].status).toBe(401);
    expect(json.errors[0].message).toBeTruthy();
    expect(json.token).toBeUndefined();
  });

  test("TC-AUTH-004 login rejects a wrong password", async ({ request }) => {
    const response = await login(request, "admin@example.com", "WrongPassword!");
    expect(response.status()).toBe(401);
    expect((await response.json()).errors[0].status).toBe(401);
  });

  test("TC-AUTH-005 login rejects a non-admin user", async ({ request }) => {
    const response = await login(request, "candidate@example.com", "Password123!");
    expect(response.status()).toBe(401);
    expect((await response.json()).token).toBeUndefined();
  });

  test("TC-AUTH-006 login response and token contain the documented claims", async ({
    request,
  }) => {
    const json = await (await login(request, "admin@example.com", "admin123")).json();
    const [encodedHeader] = json.token.split(".");
    const header = JSON.parse(
      Buffer.from(encodedHeader, "base64url").toString("utf8"),
    );
    expect(header.alg).toBe("HS256");
    const payload = decodePayload(json.token);
    expect(payload.user_id).toBe(json.user.id);
    expect(payload.role).toBe(json.user.role);
    expect(payload.scheme).toBeTruthy();
    expect(payload.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  test("TC-AUTH-007 token lifetime defaults to three days", async ({
    request,
  }) => {
    const json = await (await login(request, "admin@example.com", "admin123")).json();
    const payload = decodePayload(json.token);
    const remaining = Number(payload.exp) - Math.floor(Date.now() / 1000);
    expect(Math.abs(remaining - 259_200)).toBeLessThan(120);
  });

  test("TC-AUTH-008 token lifetime honours TOKEN_EXPIRATION_TIME", async ({
    request,
  }) => {
    const configured = Number(readApiSetting("TOKEN_EXPIRATION_TIME") ?? 259_200);
    const json = await (await login(request, "admin@example.com", "admin123")).json();
    const payload = decodePayload(json.token);
    const remaining = Number(payload.exp) - Math.floor(Date.now() / 1000);
    expect(Math.abs(remaining - configured)).toBeLessThan(120);
  });

  test("TC-AUTH-009 a valid token authorizes a protected endpoint", async ({
    request,
  }) => {
    const response = await api(request).get("/assessments");
    expect(response.status()).toBe(200);
    expect(Array.isArray((await response.json()).assessments)).toBe(true);
  });

  test("TC-AUTH-010 missing token is rejected with 401", async ({ request }) => {
    const response = await request.get(`${API_URL}/assessments`, {
      headers: { "X-Tenant-Scheme": "test-corp" },
    });
    expect(response.status()).toBe(401);
    const json = await response.json();
    expect(json.errors[0].status).toBe(401);
    expect(json.errors[0].message).toBe("Missing token");
  });

  test("TC-AUTH-011 invalid or expired token is rejected with 401", async ({
    request,
  }) => {
    const f = fixtures();
    const expired = mintToken({
      user_id: 1,
      role: "admin",
      scheme: "test-corp",
      exp: Math.floor(Date.now() / 1000) - 60,
    });
    const wrongSecret = mintToken(
      { user_id: 1, role: "admin", scheme: "test-corp" },
      "definitely-not-the-secret",
    );
    for (const token of [expired, wrongSecret]) {
      const response = await request.get(`${API_URL}/assessments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(response.status()).toBe(401);
      expect((await response.json()).errors[0].status).toBe(401);
    }
    expect(f.prefix).toBeTruthy();
  });

  test("TC-AUTH-012 insufficient role is rejected with 403", async ({
    request,
  }) => {
    const token = mintToken({ user_id: 1, role: "user", scheme: "test-corp" });
    const response = await request.get(`${API_URL}/assessments`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status()).toBe(403);
    expect((await response.json()).errors[0].message).toBe(
      "Unauthorized request",
    );
  });

  test("TC-AUTH-013 JWT scheme takes precedence over header and referer", async ({
    request,
  }) => {
    const f = fixtures();
    const token = mintToken({ user_id: 1, role: "admin", scheme: "test-corp" });
    const response = await request.get(`${API_URL}/assessments?per_page=100`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Tenant-Scheme": "globex",
        Referer: "https://globex.example/",
      },
    });
    expect(response.status()).toBe(200);
    const ids = (await response.json()).assessments.map((a: any) => a.id);
    expect(ids).not.toContain(f.verdict.globex.assessmentId);
  });

  test("TC-AUTH-014 X-Tenant-Scheme resolves the tenant when the JWT has no scheme", async ({
    request,
  }) => {
    const f = fixtures();
    const token = mintToken({ user_id: 1, role: "admin" });
    const response = await request.get(`${API_URL}/assessments?per_page=100`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Tenant-Scheme": "globex",
      },
    });
    expect(response.status()).toBe(200);
    const ids = (await response.json()).assessments.map((a: any) => a.id);
    expect(ids).toContain(f.verdict.globex.assessmentId);
  });

  test("TC-AUTH-015 Referer host resolves the tenant as last fallback", async ({
    request,
  }) => {
    const f = fixtures();
    const token = mintToken({ user_id: 1, role: "admin" });
    const response = await request.get(`${API_URL}/assessments?per_page=100`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Referer: "https://globex.example/interviews",
      },
    });
    expect(response.status()).toBe(200);
    const ids = (await response.json()).assessments.map((a: any) => a.id);
    expect(ids).toContain(f.verdict.globex.assessmentId);
  });

  test("TC-AUTH-016 unresolvable tenant returns 403", async ({ request }) => {
    const token = mintToken({ user_id: 1, role: "admin" });
    const response = await request.get(`${API_URL}/assessments`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status()).toBe(403);
    expect((await response.json()).errors[0].message).toContain("Tenant not found");
  });

  test("TC-AUTH-017 tenant-scoped models filter reads by Current.tenant_id", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const list = await (await client.get("/assessments", { per_page: 100 })).json();
    expect(list.assessments.map((a: any) => a.id)).not.toContain(
      f.verdict.globex.assessmentId,
    );
    const foreign = await client.get(
      `/assessments/${f.verdict.globex.assessmentId}`,
    );
    expect(foreign.status()).toBe(404);
  });

  test("TC-AUTH-018 tenant-scoped models assign Current.tenant_id on create", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessment = await createAssessment(
      client,
      uniqueName(f.prefix, "AUTH-018"),
    );

    const own = await client.get(`/assessments/${assessment.id}`);
    expect(own.status()).toBe(200);

    const globexToken = mintToken({
      user_id: 1,
      role: "admin",
      scheme: "globex",
    });
    const foreign = await new ApiClient(request, globexToken).get(
      `/assessments/${assessment.id}`,
    );
    expect(foreign.status()).toBe(404);
  });

  test("TC-AUTH-019 web stores and attaches the auth token", async ({ page }) => {
    await page.goto("/login");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.locator("#email").fill("admin@example.com");
    await page.locator("#password").fill("admin123");

    const requestPromise = page.waitForRequest(
      (request) =>
        request.url().includes("/api/v1/assessments") &&
        request.method() === "GET",
    );
    await page.getByRole("button", { name: /sign in/i }).click();
    const protectedRequest = await requestPromise;
    expect(protectedRequest.headers()["authorization"]).toMatch(/^Bearer eyJ/);
    await expect(page).toHaveURL(/\/assessments$/);
    const token = await page.evaluate(() => localStorage.getItem("auth_token"));
    expect(token).toMatch(/^eyJ/);
  });

  test("TC-AUTH-021 logout clears the token and navigates to login", async ({
    page,
  }) => {
    await page.goto("/assessments");
    await page.getByRole("button", { name: /logout/i }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem("auth_token"))).toBeNull();
    await page.goto("/assessments");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("TC-AUTH-023 assessor identity is trusted from JWT claims", async ({
    request,
  }) => {
    const token = mintToken({
      user_id: 9_999_999,
      role: "admin",
      scheme: "test-corp",
    });
    const response = await request.get(`${API_URL}/assessments`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status()).toBe(200);
  });

  test("TC-AUTH-024 login uses X-Tenant-Scheme to choose the tenant", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await login(
      request,
      "admin@example.com",
      "admin123",
      { "X-Tenant-Scheme": "globex" },
    );
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(decodePayload(json.token).scheme).toBe("globex");

    const list = await request.get(`${API_URL}/assessments?per_page=100`, {
      headers: { Authorization: `Bearer ${json.token}` },
    });
    const ids = (await list.json()).assessments.map((a: any) => a.id);
    expect(ids).toContain(f.verdict.globex.assessmentId);
  });

  test("TC-AUTH-025 login falls back to the first organization row", async ({
    request,
  }) => {
    const json = await (await login(request, "admin@example.com", "admin123")).json();
    expect(decodePayload(json.token).scheme).toBe("test-corp");
  });
});

test.describe("AUTH — failed verdict regressions", () => {
  test("TC-AUTH-022 self-service signup is reachable and functional", async ({
    page,
    request,
  }) => {
    await page.goto("/signup");
    await expect(
      page.getByText("Create an account"),
      "the /signup route must render the signup form",
    ).toBeVisible();

    const email = `e2e-signup-${Date.now()}@example.com`;
    const response = await request.post(`${API_URL}/signup`, {
      // A caller must not be able to self-assign the admin role.
      data: { email, password: "Password123!", role: "admin" },
    });

    expect(
      response.status(),
      `POST /signup must exist, got HTTP ${response.status()}`,
    ).toBe(201);

    const body = await response.json();
    expect(body.token, "signup must return an authenticated session").toBeTruthy();
    expect(body.user.role).toBe("user");
    expect(decodePayload(body.token).role).toBe("user");
  });
});
