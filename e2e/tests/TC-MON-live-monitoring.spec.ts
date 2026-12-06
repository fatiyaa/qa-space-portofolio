import { expect, test } from "@playwright/test";
import { api } from "../lib/api";
import { endSession } from "../lib/factories";
import { fixtures } from "../lib/fixtures";

test.describe("MON — live monitoring verdicts", () => {
  test("TC-MON-007 monitor displays per-skill coverage details", async ({
    page,
    request,
  }) => {
    const f = fixtures();
    const session = await (
      await api(request).get(`/sessions/${f.verdict.monitorSessionId}`)
    ).json();
    await page.goto(
      `/assessments/${session.session.assessment_id}/sessions/${f.verdict.monitorSessionId}/monitor`,
    );
    await expect(page.getByText("Coverage Status")).toBeVisible();
    await expect(page.getByText(/Coverage 1/)).toBeVisible();
    await expect(page.getByText(/Coverage 2/)).toBeVisible();
    await expect(page.getByText(/Coverage 3/)).toBeVisible();
    await expect(page.getByText(/Coverage 4/)).toBeVisible();
    await expect(page.getByText(/1 probe/).first()).toBeVisible();
    await expect(page.getByText(/2 probes/).first()).toBeVisible();
    await expect(page.getByText(/3 probes/).first()).toBeVisible();
    await expect(page.getByText(/initiated/i).first()).toBeVisible();
    await expect(page.getByText(/partial/i).first()).toBeVisible();
    await expect(page.getByText(/covered/i).first()).toBeVisible();
    await expect(page.getByText("Discovered").first()).toBeVisible();
    await expect(page.getByText(f.verdict.discoveredLabel).first()).toBeVisible();
  });

  test("TC-MON-008 monitor polls transcript every three seconds and shows ten turns", async ({
    page,
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const session = await (await client.get(`/sessions/${f.verdict.transcriptSessionId}`)).json();
    let transcriptPolls = 0;
    page.on("request", (request) => {
      if (request.url().includes("/transcript")) transcriptPolls += 1;
    });

    await page.goto(
      `/assessments/${session.session.assessment_id}/sessions/${f.verdict.transcriptSessionId}/monitor`,
    );
    await expect(page.getByText(/transcript turn 12/)).toBeVisible();
    await expect(page.getByText(/transcript turn 3/)).toBeVisible();
    await expect(page.getByText(/transcript turn 2$/)).toHaveCount(0);
    await expect(page.getByText(/transcript turn 1$/)).toHaveCount(0);

    const before = transcriptPolls;
    await page.waitForTimeout(4_000);
    expect(transcriptPolls).toBeGreaterThan(before);
  });

  test("TC-MON-009 monitor shows elapsed time and connection status", async ({
    page,
    request,
  }) => {
    const f = fixtures();
    const session = await (
      await api(request).get(`/sessions/${f.verdict.monitorSessionId}`)
    ).json();
    await page.goto(
      `/assessments/${session.session.assessment_id}/sessions/${f.verdict.monitorSessionId}/monitor`,
    );
    await expect(page.getByText(/^\d{2}:\d{2}$/)).toBeVisible();
    await expect(page.getByText(/^(Live|Reconnecting\.\.\.)$/)).toBeVisible();
  });

  test("TC-MON-011 ended session shows a banner and portfolio link", async ({
    page,
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const session = await (await client.get(`/sessions/${f.verdict.liveSessionId}`)).json();
    await page.goto(
      `/assessments/${session.session.assessment_id}/sessions/${f.verdict.liveSessionId}/monitor`,
    );
    await expect(page.getByText("Live Monitor")).toBeVisible();

    expect((await endSession(client, f.verdict.liveSessionId, "manual_assessor")).status()).toBe(
      200,
    );
    await expect(page.getByText("Session ended")).toBeVisible();
    await expect(page.getByRole("button", { name: /view portfolio/i }).first()).toBeVisible();
  });
});
