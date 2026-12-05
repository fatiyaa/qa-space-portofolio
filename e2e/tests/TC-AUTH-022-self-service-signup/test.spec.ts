import { expect, test } from "@playwright/test";
import { API_URL } from "../../lib/env";

test("signup page renders and the signup endpoint creates an account", async ({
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
    data: { email, password: "Password123!", role: "user" },
  });

  expect(
    response.status(),
    `POST /signup must exist, got HTTP ${response.status()}`,
  ).toBe(201);

  const body = await response.json();
  expect(body.token, "signup must return an authenticated session").toBeTruthy();
});
