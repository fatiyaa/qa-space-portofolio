import { expect, test } from "@playwright/test";
import { api } from "../lib/api";
import { fixtures } from "../lib/fixtures";

function comparison(report: any, label: string) {
  const row = report.skill_comparisons.find((c: any) => c.skill_label === label);
  expect(row, `missing comparison row for ${label}`).toBeTruthy();
  return row;
}

test.describe("FIT — fit/gap analysis verdicts", () => {
  test("TC-FIT-001 request fit/gap for a completed portfolio and vacancy", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).post(
      `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap`,
      { vacancy_id: f.fitgapMatrix.vacancyId },
    );
    expect([200, 202]).toContain(response.status());
  });

  test("TC-FIT-002 cached report is returned without regeneration", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).post(
      `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap`,
      { vacancy_id: f.fitgapMatrix.vacancyId },
    );
    expect(response.status()).toBe(200);
    expect((await response.json()).report.id).toBeTruthy();
  });

  test("TC-FIT-003 uncached report queues generation and returns 202", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).post(
      `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap`,
      { vacancy_id: f.fitgapMatrix.uncachedVacancyId },
    );
    expect(response.status()).toBe(202);
    expect((await response.json()).status).toBe("generating");
  });

  test("TC-FIT-005 get an existing fit/gap report", async ({ request }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap/${f.fitgapMatrix.vacancyId}`,
    );
    expect(response.status()).toBe(200);
    expect((await response.json()).report.skill_comparisons.length).toBeGreaterThan(0);
  });

  test("TC-FIT-006 get a missing fit/gap report returns 404", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap/999999`,
    );
    expect(response.status()).toBe(404);
    expect((await response.json()).errors[0].status).toBe(404);
  });

  test("TC-FIT-007 override replaces the AI level in the comparison", async ({
    request,
  }) => {
    const f = fixtures();
    const report = await (
      await api(request).get(
        `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap/${f.fitgapMatrix.vacancyId}`,
      )
    ).json();
    const row = comparison(report.report, f.fitgapMatrix.overrideSkillLabel);
    expect(row.candidate_level).toBe(4);
    expect(row.delta).toBe(0);
    expect(row.result).toBe("match");
  });

  test("TC-FIT-008 AI level is used when no override exists", async ({
    request,
  }) => {
    const f = fixtures();
    const report = await (
      await api(request).get(
        `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap/${f.fitgapMatrix.vacancyId}`,
      )
    ).json();
    const row = comparison(report.report, f.fitgapMatrix.matchLabel);
    expect(row.candidate_level).toBe(3);
    expect(row.result).toBe("match");
  });

  test("TC-FIT-009 result match and exceed", async ({ request }) => {
    const f = fixtures();
    const report = await (
      await api(request).get(
        `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap/${f.fitgapMatrix.vacancyId}`,
      )
    ).json();
    expect(comparison(report.report, f.fitgapMatrix.matchLabel).delta).toBe(0);
    expect(comparison(report.report, f.fitgapMatrix.matchLabel).result).toBe("match");
    expect(comparison(report.report, f.fitgapMatrix.exceedLabel).delta).toBe(2);
    expect(comparison(report.report, f.fitgapMatrix.exceedLabel).result).toBe("exceed");
  });

  test("TC-FIT-010 result gap", async ({ request }) => {
    const f = fixtures();
    const report = await (
      await api(request).get(
        `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap/${f.fitgapMatrix.vacancyId}`,
      )
    ).json();
    const row = comparison(report.report, f.fitgapMatrix.gapLabel);
    expect(row.delta).toBe(-2);
    expect(row.result).toBe("gap");
  });

  test("TC-FIT-011 result not_assessed", async ({ request }) => {
    const f = fixtures();
    const report = await (
      await api(request).get(
        `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap/${f.fitgapMatrix.vacancyId}`,
      )
    ).json();
    const row = comparison(report.report, f.fitgapMatrix.notAssessedLabel);
    expect(row.result).toBe("not_assessed");
    expect(row.candidate_level).toBeNull();
  });

  test("TC-FIT-012 comparison includes all documented fields", async ({
    request,
  }) => {
    const f = fixtures();
    const report = await (
      await api(request).get(
        `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap/${f.fitgapMatrix.vacancyId}`,
      )
    ).json();
    for (const row of report.report.skill_comparisons) {
      expect(row.skill_label).toEqual(expect.any(String));
      expect(row.expected_level).toEqual(expect.any(Number));
      expect(row.result).toEqual(expect.any(String));
      expect("skill_id" in row).toBe(true);
      expect("candidate_level" in row).toBe(true);
      expect("confidence" in row).toBe(true);
      expect("delta" in row).toBe(true);
    }
  });

  test("TC-FIT-013 report includes culture and overall narratives", async ({
    request,
  }) => {
    const f = fixtures();
    const report = await (
      await api(request).get(
        `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap/${f.fitgapMatrix.vacancyId}`,
      )
    ).json();
    expect(report.report.culture_narrative).toBeTruthy();
    expect(report.report.overall_narrative).toBeTruthy();
  });

  test("TC-FIT-015 report is unique per portfolio and vacancy", async ({
    request,
  }) => {
    const f = fixtures();
    const first = await (
      await api(request).post(`/portfolios/${f.fitgapMatrix.portfolioId}/fitgap`, {
        vacancy_id: f.fitgapMatrix.vacancyId,
      })
    ).json();
    const second = await (
      await api(request).post(`/portfolios/${f.fitgapMatrix.portfolioId}/fitgap`, {
        vacancy_id: f.fitgapMatrix.vacancyId,
      })
    ).json();
    expect(second.report.id).toBe(first.report.id);
  });

  test("TC-FIT-017 fit/gap cannot be generated for an incomplete portfolio", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const requestResponse = await client.post(
      `/portfolios/${f.verdict.generatingPortfolioId}/fitgap`,
      { vacancy_id: f.fitgapMatrix.vacancyId },
    );
    expect(requestResponse.status()).toBe(422);

    const regenerate = await client.post(
      `/portfolios/${f.verdict.generatingPortfolioId}/regenerate_fitgap`,
      { vacancy_id: f.fitgapMatrix.vacancyId },
    );
    expect(regenerate.status()).toBe(422);
  });

  test("TC-FIT-022 UI shows generating state and polls every five seconds", async ({
    page,
  }) => {
    const f = fixtures();
    const session = await (
      await api(page.request).get(`/sessions/${f.verdict.generatingPortfolioSessionId}`)
    ).json();
    let reportPolls = 0;
    await page.route("**/api/v1/sessions/*/portfolio", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          portfolio: {
            id: 12345,
            session_id: f.verdict.generatingPortfolioSessionId,
            generation_status: "complete",
            skills: [],
            overrides: [],
          },
        }),
      });
    });
    await page.route(/\/api\/v1\/portfolios\/\d+\/fitgap/, async (route) => {
      if (route.request().method() === "GET") {
        reportPolls += 1;
        await route.fulfill({
          status: 404,
          contentType: "application/json",
          body: JSON.stringify({ errors: [{ status: 404, message: "missing" }] }),
        });
      } else {
        await route.fulfill({
          status: 202,
          contentType: "application/json",
          body: JSON.stringify({ status: "generating" }),
        });
      }
    });

    await page.goto(
      `/assessments/${session.session.assessment_id}/sessions/${f.verdict.generatingPortfolioSessionId}/fitgap/${f.fitgapMatrix.vacancyId}`,
    );
    await expect(page.getByText("Generating fit/gap report...")).toBeVisible();
    const before = reportPolls;
    await page.waitForTimeout(6_000);
    expect(reportPolls).toBeGreaterThan(before);
  });

  test("TC-FIT-023 UI shows totals for match, gap, and exceed", async ({
    page,
  }) => {
    const f = fixtures();
    await page.goto(
      `/assessments/${f.fitgapMatrix.assessmentId}/sessions/${f.fitgapMatrix.sessionId}/fitgap/${f.fitgapMatrix.vacancyId}`,
    );
    await expect(page.getByText("Skill Comparison")).toBeVisible();
    await expect(page.getByText(/Match: 2 skills/)).toBeVisible();
    await expect(page.getByText(/Gap: 1 skill/)).toBeVisible();
    await expect(page.getByText(/Exceeds: 1 skill/)).toBeVisible();
  });

  test("TC-FIT-004 regenerate deletes the old report and queues a new one", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).post(
      `/portfolios/${f.fitgapMatrix.portfolioId}/regenerate_fitgap`,
      { vacancy_id: f.fitgapMatrix.vacancyId },
    );
    expect(response.status()).toBe(202);
    const json = await response.json();
    expect(json.status).toBe("generating");
    expect(json.message).toBeTruthy();
  });

  test("TC-FIT-016 override change regenerates the report", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const response = await client.post(
      `/portfolio_skills/${f.fitgapMatrix.overrideSkillId}/override`,
      { override: { override_level: 5, assessor_notes: "changed override" } },
    );
    expect([200, 201]).toContain(response.status());

    const report = await client.get(
      `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap/${f.fitgapMatrix.vacancyId}`,
    );
    // The existing report is invalidated; the worker may already have rebuilt it.
    if (report.status() === 200) {
      const row = comparison((await report.json()).report, f.fitgapMatrix.overrideSkillLabel);
      expect(row.candidate_level).toBe(5);
      expect(row.result).toBe("exceed");
    } else {
      expect(report.status()).toBe(404);
    }
  });

  test("TC-FIT-019 editing a vacancy invalidates or regenerates existing reports", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const vacancy = await (
      await client.get(`/vacancies/${f.fitgapMatrix.vacancyId}`)
    ).json();
    const skills = vacancy.vacancy.skills.map((skill: any) => ({
      id: skill.id,
      skill_id: skill.skill_id,
      skill_label: skill.skill_label,
      expected_level: skill.skill_label === f.fitgapMatrix.matchLabel ? 5 : skill.expected_level,
    }));

    const response = await client.put(`/vacancies/${f.fitgapMatrix.vacancyId}`, {
      vacancy: {
        role_title: vacancy.vacancy.role_title,
        vacancy_skills_attributes: skills,
      },
    });
    expect(response.status()).toBe(200);

    let status = 0;
    let finalLevel: number | undefined;
    for (let attempt = 0; attempt < 30; attempt++) {
      const report = await client.get(
        `/portfolios/${f.fitgapMatrix.portfolioId}/fitgap/${f.fitgapMatrix.vacancyId}`,
      );
      status = report.status();
      if (status === 404) break;
      expect(status).toBe(200);
      const row = comparison((await report.json()).report, f.fitgapMatrix.matchLabel);
      finalLevel = row.expected_level;
      if (finalLevel === 5) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    expect([200, 404]).toContain(status);
    if (status === 200) {
      expect(finalLevel).toBe(5);
    }
  });
});

test.describe("FIT — failed verdict regressions", () => {
  test("TC-FIT-018 empty vacancy cannot start a fit/gap report", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);

    const response = await client.post(
      `/portfolios/${f.fitgap.portfolioId}/fitgap`,
      { fitgap: { vacancy_id: f.emptyVacancyId } },
    );

    expect(
      [400, 422],
      `empty vacancy must be rejected before queueing, got HTTP ${response.status()}`,
    ).toContain(response.status());
  });

  test("TC-FIT-020 UI displays the required level", async ({ page }) => {
    const f = fixtures();
    const { assessmentId, sessionId, vacancyId, requiredLevels } = f.fitgap;

    await page.goto(
      `/assessments/${assessmentId}/sessions/${sessionId}/fitgap/${vacancyId}`,
    );

    const table = page.locator("table");
    await expect(table).toBeVisible();

    for (const [label, level] of Object.entries(requiredLevels)) {
      const row = table.locator("tbody tr").filter({ hasText: label });
      await expect(row, `missing comparison row for ${label}`).toHaveCount(1);

      const requiredCell = row.locator("td").nth(1);
      await expect(
        requiredCell,
        `required level for ${label} must render as L${level}, not empty or undefined`,
      ).toHaveText(`L${level}`);
    }
  });

  test("TC-FIT-021 UI marks overridden levels", async ({ page }) => {
    const f = fixtures();
    const { assessmentId, sessionId, vacancyId, overriddenSkillLabel } = f.fitgap;

    await page.goto(
      `/assessments/${assessmentId}/sessions/${sessionId}/fitgap/${vacancyId}`,
    );

    const table = page.locator("table");
    await expect(table).toBeVisible();

    const row = table
      .locator("tbody tr")
      .filter({ hasText: overriddenSkillLabel });
    await expect(row).toHaveCount(1);

    const candidateCell = row.locator("td").nth(2);
    await expect(
      candidateCell,
      "an overridden candidate level must carry the override marker",
    ).toContainText("✏");
  });
});
