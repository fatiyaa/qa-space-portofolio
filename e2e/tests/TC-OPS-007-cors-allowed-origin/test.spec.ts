import { expect, test } from "@playwright/test";
import { API_URL, WEB_URL } from "../../lib/env";

test("CORS echoes the configured origin instead of a wildcard", async ({
  request,
}) => {
  const response = await request.fetch(`${API_URL}/assessments`, {
    method: "OPTIONS",
    headers: {
      Origin: WEB_URL,
      "Access-Control-Request-Method": "GET",
      "Access-Control-Request-Headers": "authorization",
    },
  });

  expect(response.status()).toBeLessThan(400);
  expect(
    response.headers()["access-control-allow-origin"],
    `configured origin ${WEB_URL} must be allowed explicitly`,
  ).toBe(WEB_URL);
});
