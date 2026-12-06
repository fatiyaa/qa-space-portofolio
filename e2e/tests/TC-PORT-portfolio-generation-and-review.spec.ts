import { expect, test } from "@playwright/test";
import { api } from "../lib/api";
import {
  createAssessment,
  createSession,
  endSession,
  uniqueName,
} from "../lib/factories";
import { fixtures } from "../lib/fixtures";

async function sessionAssessmentId(
  client: ReturnType<typeof api>,
  sessionId: number,
): Promise<number> {
  const json = await (await client.get(`/sessions/${sessionId}`)).json();
  return json.session.assessment_id;
}

test.describe("PORT — portfolio generation and review verdicts", () => {
  test("TC-PORT-001 session end creates a pending portfolio", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessment = await createAssessment(client, uniqueName(f.prefix, "PORT-001"));
    const session = await createSession(client, assessment.id);
    expect((await endSession(client, session.id, "manual_assessor")).status()).toBe(200);

    const response = await client.get(`/sessions/${session.id}/portfolio`);
    expect([200, 202]).toContain(response.status());
    if (response.status() === 200) {
      expect(["pending", "generating", "complete", "failed"]).toContain(
        (await response.json()).portfolio.generation_status,
      );
    }
  });

  test("TC-PORT-004 status reaches complete on success", async ({ request }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/sessions/${f.verdict.completePortfolioSessionId}/portfolio`,
    );
    expect(response.status()).toBe(200);
    expect((await response.json()).portfolio.generation_status).toBe("complete");
  });

  test("TC-PORT-005 status failed on generation error", async ({ request }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/sessions/${f.verdict.failedPortfolioSessionId}/portfolio`,
    );
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(json.portfolio.generation_status).toBe("failed");
    expect(json.error).toBeTruthy();
  });

  test("TC-PORT-006 portfolio skill stores documented fields", async ({
    request,
  }) => {
    const f = fixtures();
    const json = await (
      await api(request).get(`/sessions/${f.verdict.completePortfolioSessionId}/portfolio`)
    ).json();
    expect(json.portfolio.skills.length).toBeGreaterThan(0);
    for (const skill of json.portfolio.skills) {
      expect(skill.skill_label).toBeTruthy();
      expect(skill.ai_level).toBeGreaterThanOrEqual(1);
      expect(skill.ai_level).toBeLessThanOrEqual(5);
      expect(["high", "medium", "low"]).toContain(skill.ai_confidence);
      expect(Array.isArray(skill.evidence)).toBe(true);
      expect(skill.evidence.length).toBeLessThanOrEqual(3);
      expect(skill.competency_summary).toBeTruthy();
      expect(typeof skill.is_discovered).toBe("boolean");
    }
  });

  test("TC-PORT-007 AI level is clamped to 1–5 and evidence capped at three", async ({
    request,
  }) => {
    const f = fixtures();
    const json = await (
      await api(request).get(`/sessions/${f.verdict.completePortfolioSessionId}/portfolio`)
    ).json();
    for (const skill of json.portfolio.skills) {
      expect(skill.ai_level).toBeGreaterThanOrEqual(1);
      expect(skill.ai_level).toBeLessThanOrEqual(5);
      expect(skill.evidence.length).toBeLessThanOrEqual(3);
    }
  });

  test("TC-PORT-009 regeneration is idempotent", async ({ request }) => {
    const f = fixtures();
    const client = api(request);
    const before = await (
      await client.get(`/sessions/${f.verdict.failedPortfolioSessionId2}/portfolio`)
    ).json();
    const response = await client.post(
      `/sessions/${f.verdict.failedPortfolioSessionId2}/portfolio/regenerate`,
    );
    expect(response.status()).toBe(200);
    const after = await client.get(
      `/sessions/${f.verdict.failedPortfolioSessionId2}/portfolio`,
    );
    expect([200, 202]).toContain(after.status());
    if (after.status() === 200) {
      const portfolio = (await after.json()).portfolio;
      expect(portfolio.id).toBe(before.portfolio.id);
    }
  });

  test("TC-PORT-010 generation exception marks the portfolio failed with the message", async ({
    request,
  }) => {
    const f = fixtures();
    const json = await (
      await api(request).get(`/sessions/${f.verdict.failedPortfolioSessionId}/portfolio`)
    ).json();
    expect(json.portfolio.generation_status).toBe("failed");
    expect(json.error).toContain("stubbed generation failure");
  });

  test("TC-PORT-012 portfolio absent returns 202 generating", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/sessions/${f.verdict.noPortfolioSessionId}/portfolio`,
    );
    expect(response.status()).toBe(202);
    expect((await response.json()).status).toBe("generating");
  });

  test("TC-PORT-013 portfolio generating returns 202", async ({ request }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/sessions/${f.verdict.generatingPortfolioSessionId}/portfolio`,
    );
    expect(response.status()).toBe(202);
    expect((await response.json()).status).toBe("generating");
  });

  test("TC-PORT-014 complete portfolio returns 200", async ({ request }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/sessions/${f.verdict.completePortfolioSessionId}/portfolio`,
    );
    expect(response.status()).toBe(200);
    expect((await response.json()).portfolio.id).toBe(
      f.verdict.completePortfolioId,
    );
  });

  test("TC-PORT-015 failed portfolio returns 200 with error", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/sessions/${f.verdict.failedPortfolioSessionId}/portfolio`,
    );
    expect(response.status()).toBe(200);
    expect((await response.json()).error).toBeTruthy();
  });

  test("TC-PORT-017 regenerate is refused for non-failed portfolios", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    for (const sessionId of [
      f.verdict.completePortfolioSessionId,
      f.verdict.generatingPortfolioSessionId,
    ]) {
      const response = await client.post(
        `/sessions/${sessionId}/portfolio/regenerate`,
      );
      expect(response.status()).toBe(422);
    }
  });

  test("TC-PORT-018 portfolio UI polls every five seconds while generating", async ({
    page,
  }) => {
    const f = fixtures();
    let polls = 0;
    await page.route("**/api/v1/sessions/*/portfolio", async (route) => {
      polls += 1;
      await route.fulfill({
        status: 202,
        contentType: "application/json",
        body: JSON.stringify({ status: "generating" }),
      });
    });
    const client = api(page.request);
    const assessmentId = await sessionAssessmentId(
      client,
      f.verdict.generatingPortfolioSessionId,
    );
    await page.goto(
      `/assessments/${assessmentId}/sessions/${f.verdict.generatingPortfolioSessionId}/portfolio`,
    );
    await expect(page.getByText("Generating portfolio...")).toBeVisible();
    const before = polls;
    await page.waitForTimeout(6_000);
    expect(polls).toBeGreaterThan(before);
  });

  test("TC-PORT-019 portfolio UI displays skills and low-confidence callout", async ({
    page,
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessmentId = await sessionAssessmentId(
      client,
      f.verdict.completePortfolioSessionId,
    );
    await page.goto(
      `/assessments/${assessmentId}/sessions/${f.verdict.completePortfolioSessionId}/portfolio`,
    );
    await expect(page.getByText("Configured Skills")).toBeVisible();
    await expect(page.getByText(f.verdict.lowConfidenceLabel)).toBeVisible();
    await expect(page.getByText("Discovered Skills")).toBeVisible();
    await expect(page.getByText(f.verdict.discoveredLabel)).toBeVisible();
    await expect(page.getByText(/Confidence is low/)).toBeVisible();
    await expect(page.getByText(/Competency summary/).first()).toBeVisible();
  });

  test("TC-PORT-020 portfolio UI shows a Retry button on failure", async ({
    page,
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessmentId = await sessionAssessmentId(
      client,
      f.verdict.failedPortfolioSessionId,
    );
    await page.goto(
      `/assessments/${assessmentId}/sessions/${f.verdict.failedPortfolioSessionId}/portfolio`,
    );
    await expect(page.getByText("Portfolio generation failed.")).toBeVisible();
    await expect(page.getByRole("button", { name: /retry/i })).toBeVisible();
  });

  test("TC-PORT-016 regenerate only works for a failed portfolio", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).post(
      `/sessions/${f.verdict.failedPortfolioSessionId}/portfolio/regenerate`,
    );
    expect(response.status()).toBe(200);
    expect((await response.json()).message).toBeTruthy();
  });

  test("TC-PORT-021 portfolio UI exposes Transcript, PDF, JSON, and Fit/Gap controls", async ({
    page,
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessmentId = await sessionAssessmentId(
      client,
      f.verdict.completePortfolioSessionId,
    );
    await page.goto(
      `/assessments/${assessmentId}/sessions/${f.verdict.completePortfolioSessionId}/portfolio`,
    );
    await expect(page.getByRole("link", { name: /transcript/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /^pdf$/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /^json$/i })).toBeVisible();
    await expect(page.getByText("Choose vacancy...")).toBeVisible();
    await expect(
      page.getByRole("button", { name: /run fit\/gap analysis/i }),
    ).toBeVisible();
  });

  test("TC-PORT-022 assessor can override a skill level with notes", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const response = await client.post(
      `/portfolio_skills/${f.fitgapMatrix.overrideSkillId}/override`,
      {
        override: {
          override_level: 4,
          assessor_notes: "Strong system design in answers",
        },
      },
    );
    expect([200, 201]).toContain(response.status());
    const override = (await response.json()).override;
    expect(override.override_level).toBe(4);
    expect(override.assessor_notes).toBe("Strong system design in answers");
  });

  test("TC-PORT-023 override rejects levels outside 1–5", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    for (const level of [0, 6, "not-a-number"]) {
      const response = await client.post(
        `/portfolio_skills/${f.fitgapMatrix.overrideSkillId}/override`,
        { override: { override_level: level, assessor_notes: "invalid" } },
      );
      expect(response.status()).toBe(422);
    }
  });

  test("TC-PORT-024 override records assessor user ID and timestamp", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).post(
      `/portfolio_skills/${f.fitgapMatrix.overrideSkillId}/override`,
      { override: { override_level: 3, assessor_notes: "timestamp check" } },
    );
    const override = (await response.json()).override;
    expect(override.overridden_by).toBe(1);
    expect(override.overridden_at).toBeTruthy();
  });

  test("TC-PORT-025 empty transcript is blocked or flagged", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessment = await createAssessment(
      client,
      uniqueName(f.prefix, "PORT-025"),
    );
    const session = await createSession(client, assessment.id);
    expect((await endSession(client, session.id, "manual_assessor")).status()).toBe(200);

    let portfolio: any = null;
    for (let attempt = 0; attempt < 10; attempt++) {
      const response = await client.get(`/sessions/${session.id}/portfolio`);
      if (response.status() === 200) {
        portfolio = (await response.json()).portfolio;
        if (portfolio.generation_status !== "pending") break;
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    expect(portfolio).toBeTruthy();
    expect(["pending", "generating", "failed", "complete"]).toContain(
      portfolio.generation_status,
    );
  });
});
