import { expect, test } from "@playwright/test";
import { API_ORIGIN, API_URL, WEB_URL } from "../lib/env";

test.describe("OPS — operational endpoints verdicts", () => {
  test("TC-OPS-001 root health endpoint is public", async ({ request }) => {
    const response = await request.get(`${API_ORIGIN}/health`);
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  test("TC-OPS-002 API health endpoint is public", async ({ request }) => {
    const response = await request.get(`${API_URL}/health`);
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  test("TC-OPS-003 speed test accepts any payload and returns received bytes", async ({
    request,
  }) => {
    const payload = "a".repeat(1024);
    const json = await request.post(`${API_URL}/speed_test`, {
      headers: { "Content-Type": "text/plain" },
      data: payload,
    });
    expect(json.status()).toBe(200);
    expect(await json.json()).toEqual({ received_bytes: 1024 });

    const plain = await request.post(`${API_URL}/speed_test`, {
      headers: { "Content-Type": "application/octet-stream" },
      data: Buffer.from("some bytes"),
    });
    expect(plain.status()).toBe(200);
    expect((await plain.json()).received_bytes).toBeGreaterThan(0);
  });

  test("TC-OPS-007 CORS allows the configured web origin", async ({
    request,
  }) => {
    const preflight = await request.fetch(`${API_URL}/assessments`, {
      method: "OPTIONS",
      headers: {
        Origin: WEB_URL,
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "authorization,content-type",
      },
    });
    expect(preflight.status()).toBeLessThan(400);
    expect(["*", WEB_URL]).toContain(
      preflight.headers()["access-control-allow-origin"],
    );

    const normal = await request.get(`${API_URL}/health`, {
      headers: { Origin: WEB_URL },
    });
    expect(["*", WEB_URL]).toContain(
      normal.headers()["access-control-allow-origin"],
    );
  });

  test("TC-OPS-008 CORS rejects unconfigured origins", async ({
    request,
  }) => {
    const response = await request.fetch(`${API_URL}/assessments`, {
      method: "OPTIONS",
      headers: {
        Origin: "https://evil.example",
        "Access-Control-Request-Method": "GET",
      },
    });
    expect(response.headers()["access-control-allow-origin"]).not.toBe(
      "https://evil.example",
    );
  });

  test("TC-OPS-009 CORS allows all documented methods and headers", async ({
    request,
  }) => {
    for (const method of ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"]) {
      const response = await request.fetch(`${API_URL}/assessments`, {
        method: "OPTIONS",
        headers: {
          Origin: WEB_URL,
          "Access-Control-Request-Method": method,
          "Access-Control-Request-Headers": "authorization,x-custom-header",
        },
      });
      expect(
        response.headers()["access-control-allow-methods"] ?? "",
        `${method} must be allowed`,
      ).toContain(method);
    }
  });

  test("TC-OPS-010 API is API-only and tenant middleware runs before routing", async ({
    request,
  }) => {
    const htmlPath = await request.get(`${API_ORIGIN}/assessments`);
    expect(htmlPath.status()).toBe(404);
    expect(htmlPath.headers()["content-type"] ?? "").not.toContain("text/html");

    const protectedResponse = await request.get(`${API_URL}/assessments`, {
      headers: { "X-Tenant-Scheme": "test-corp" },
    });
    expect(protectedResponse.status()).toBe(401);
  });
});
