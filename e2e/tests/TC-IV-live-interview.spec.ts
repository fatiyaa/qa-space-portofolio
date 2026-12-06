import { expect, test } from "@playwright/test";
import { api } from "../lib/api";
import {
  createAssessment,
  createSession,
  uniqueName,
} from "../lib/factories";
import { fixtures } from "../lib/fixtures";

test.describe("IV — live interview verdicts", () => {
  test("TC-IV-016 transcript turns are persisted with increasing numbers", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/sessions/${f.verdict.transcriptSessionId}/transcript`,
    );
    expect(response.status()).toBe(200);
    const turns = (await response.json()).turns;
    expect(turns.length).toBeGreaterThanOrEqual(12);
    const numbers = turns.map((turn: any) => turn.turn_number);
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    expect(new Set(numbers).size).toBe(numbers.length);
    expect(numbers[0]).toBeGreaterThan(0);
    for (const turn of turns) {
      expect(["ai", "candidate"]).toContain(turn.speaker);
      expect(turn.text).toBeTruthy();
    }
  });

  test("TC-IV-019 browser shows the latest ten turns", async ({
    page,
    request,
  }) => {
    const f = fixtures();
    const session = await (
      await api(request).get(`/sessions/${f.verdict.transcriptSessionId}`)
    ).json();
    await page.goto(
      `/assessments/${session.session.assessment_id}/sessions/${f.verdict.transcriptSessionId}/monitor`,
    );
    await expect(page.getByText(/transcript turn 12/)).toBeVisible();
    await expect(page.getByText(/transcript turn 3/)).toBeVisible();
    await expect(page.getByText(/transcript turn 2$/)).toHaveCount(0);
    await expect(page.getByText(/transcript turn 1$/)).toHaveCount(0);
    const bubbles = page.locator("div.rounded-lg").filter({ hasText: /transcript turn/ });
    expect(await bubbles.count()).toBeLessThanOrEqual(10);
  });

  test("TC-IV-030 candidate can end only after confirmation", async ({
    page,
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessment = await createAssessment(
      client,
      uniqueName(f.prefix, "IV-030"),
    );
    const created = await createSession(client, assessment.id);
    const session = { session: created };
    await page.route(
      /^https:\/\/(www\.google|cdn\.jsdelivr\.net|unpkg\.com|httpbin\.org|www\.httpbin\.org|postman-echo\.com)/,
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "text/plain",
          body: "x".repeat(20_000),
        });
      },
    );

    await page.goto(`/interview/${session.session.invite_token}`);
    await expect(page.getByText(/voice interview/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /start interview/i })).toBeEnabled({
      timeout: 30_000,
    });
    await page.getByRole("button", { name: /start interview/i }).click();

    const endButton = page.getByRole("button", { name: /end interview/i }).first();
    await expect(endButton).toBeVisible({ timeout: 15_000 });
    await endButton.click();
    await expect(page.getByText("End interview?")).toBeVisible();
    await page.getByRole("button", { name: /^cancel$/i }).click();
    await expect(page.getByText("End interview?")).toHaveCount(0);
    await expect(page.getByText("Interview Complete")).toHaveCount(0);

    await endButton.click();
    await page.getByRole("button", { name: /^end interview$/i }).last().click();
    await expect(page.getByText("Interview Complete")).toBeVisible();
  });
});
