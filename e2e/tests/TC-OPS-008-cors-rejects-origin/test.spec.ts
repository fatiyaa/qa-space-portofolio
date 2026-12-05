import { expect, test } from "@playwright/test";
import { API_URL } from "../../lib/env";

const DISALLOWED_ORIGIN = "https://evil.example";

test("CORS grants no origin header to an unconfigured origin", async ({
  request,
}) => {
  const response = await request.fetch(`${API_URL}/assessments`, {
    method: "OPTIONS",
    headers: {
      Origin: DISALLOWED_ORIGIN,
      "Access-Control-Request-Method": "GET",
    },
  });

  const allowOrigin = response.headers()["access-control-allow-origin"];
  expect(
    allowOrigin,
    `unconfigured origin must receive no Access-Control-Allow-Origin, got ${allowOrigin}`,
  ).toBeUndefined();
});
