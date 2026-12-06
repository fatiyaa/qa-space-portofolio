import { expect, test } from "@playwright/test";
import { api } from "../lib/api";
import { fixtures } from "../lib/fixtures";

async function mockInternetChecks(page: any) {
  await page.route(
    /^https:\/\/(www\.google|cdn\.jsdelivr\.net|unpkg\.com|httpbin\.org|www\.httpbin\.org|postman-echo\.com)/,
    async (route: any) => {
      await route.fulfill({
        status: 200,
        contentType: "text/plain",
        body: "x".repeat(20_000),
      });
    },
  );
}

async function openPreflight(page: any, request: any) {
  const f = fixtures();
  const session = await (
    await api(request).get(`/sessions/${f.verdict.pendingSessionId}`)
  ).json();
  await mockInternetChecks(page);
  await page.goto(`/interview/${session.session.invite_token}`);
  await expect(page.getByText(/voice interview/i).first()).toBeVisible();
}

test.describe("PRE — candidate preflight verdicts", () => {
  test("TC-PRE-011 microphone check shows a live input level", async ({
    page,
    request,
  }) => {
    await openPreflight(page, request);
    const microphoneRow = page
      .locator("div.px-4.py-3")
      .filter({ hasText: "Microphone" })
      .first();
    await expect(microphoneRow.getByText("Passed")).toBeVisible({
      timeout: 30_000,
    });
    await expect(microphoneRow.locator('div[class*="h-1.5"]')).toBeVisible();
  });

  test("TC-PRE-012 camera mode shows a local preview with a LIVE badge", async ({
    page,
    request,
  }) => {
    await openPreflight(page, request);
    const preview = page.locator("video");
    await expect(preview).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("LIVE", { exact: true })).toBeVisible();
  });

  test("TC-PRE-015 candidate instructions are complete", async ({
    page,
    request,
  }) => {
    await openPreflight(page, request);
    await expect(page.getByText(/This is a voice interview/i)).toBeVisible();
    await expect(page.getByText(/there are no scripts/i)).toBeVisible();
    await expect(page.getByText(/The session will last up to/i)).toBeVisible();
    await expect(page.getByText(/Your mic will be active throughout/i)).toBeVisible();
    await expect(page.getByText(/You can end anytime/i)).toBeVisible();
  });
});
