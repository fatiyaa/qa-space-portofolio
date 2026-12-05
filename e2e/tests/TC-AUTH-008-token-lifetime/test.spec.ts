import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { API_ROOT, TOKEN_LIFETIME_SCRIPT } from "../../lib/env";

test("TOKEN_EXPIRATION_TIME in the environment overrides the default token lifetime", async () => {
  test.setTimeout(180_000);

  const output = execSync(
    `bundle exec rails runner "${TOKEN_LIFETIME_SCRIPT}"`,
    {
      cwd: API_ROOT,
      env: { ...process.env, TOKEN_EXPIRATION_TIME: "3600" },
      encoding: "utf8",
      timeout: 150_000,
    },
  );

  const match = output.match(/E2E_TOKEN_EXP_MINUS_NOW=(-?\d+)/);
  expect(match, `runner produced no lifetime line:\n${output}`).not.toBeNull();

  const lifetime = Number(match![1]);
  expect(
    lifetime,
    `expected a 1 hour token when TOKEN_EXPIRATION_TIME=3600, got ${lifetime}s`,
  ).toBeGreaterThanOrEqual(3590);
  expect(lifetime).toBeLessThanOrEqual(3610);
});
