import { expect, test } from "@playwright/test";
import { api } from "../lib/api";
import { fixtures } from "../lib/fixtures";

test.describe("EXP — export verdicts", () => {
  test("TC-EXP-001 JSON export of a completed portfolio", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/portfolios/${f.fitgap.portfolioId}/export`,
      { format: "json" },
    );
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");
    expect(response.headers()["content-disposition"]).toContain(
      `portfolio-${f.fitgap.portfolioId}.json`,
    );
    const json = await response.json();
    expect(json.exported_at).toBeTruthy();
    expect(json.portfolio.id).toBe(f.fitgap.portfolioId);
  });

  test("TC-EXP-002 PDF export of a completed portfolio", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/portfolios/${f.pdf.portfolioId}/export`,
      { format: "pdf" },
    );
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
    expect(response.headers()["content-disposition"]).toContain(
      `portfolio-${f.pdf.portfolioId}.pdf`,
    );
    const bytes = await response.body();
    expect(bytes.subarray(0, 4).toString()).toBe("%PDF");
    expect(bytes.length).toBeGreaterThan(1_000);
  });

  test("TC-EXP-003 unsupported export format is rejected", async ({
    request,
  }) => {
    const f = fixtures();
    for (const format of ["xml", "csv"]) {
      const response = await api(request).get(
        `/portfolios/${f.fitgap.portfolioId}/export`,
        { format },
      );
      expect(response.status()).toBe(422);
      const json = await response.json();
      expect(json.errors[0].message).toBe("Format must be 'pdf' or 'json'");
    }
  });

  test("TC-EXP-004 missing export format records the actual default", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/portfolios/${f.fitgap.portfolioId}/export`,
    );
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");
    expect((await response.json()).portfolio).toBeTruthy();
  });

  test("TC-EXP-005 incomplete portfolio cannot be exported", async ({
    request,
  }) => {
    const f = fixtures();
    for (const format of ["json", "pdf"]) {
      const response = await api(request).get(
        `/portfolios/${f.verdict.generatingPortfolioId}/export`,
        { format },
      );
      expect(response.status()).toBe(422);
      const json = await response.json();
      expect(json.errors[0].message).toContain(
        "Portfolio is not ready for export",
      );
    }
  });

  test("TC-EXP-006 JSON export contains the documented fields", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const withoutVacancy = await (
      await client.get(`/portfolios/${f.fitgap.portfolioId}/export`, {
        format: "json",
      })
    ).json();
    expect(withoutVacancy.exported_at).toBeTruthy();
    expect(withoutVacancy.portfolio.skills.length).toBeGreaterThan(0);

    const withVacancy = await (
      await client.get(`/portfolios/${f.fitgap.portfolioId}/export`, {
        format: "json",
        vacancy_id: f.fitgap.vacancyId,
      })
    ).json();
    expect(withVacancy.fit_gap_report.skill_comparisons.length).toBeGreaterThan(0);
  });

  test("TC-EXP-007 PDF export contains all documented content", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/portfolios/${f.pdf.portfolioId}/export`,
      { format: "pdf", vacancy_id: f.pdf.vacancyId },
    );
    expect(response.status()).toBe(200);
    const bytes = await response.body();
    expect(bytes.subarray(0, 4).toString()).toBe("%PDF");
    expect(bytes.length).toBeGreaterThan(2_000);
  });

  test("TC-EXP-008 export is restricted to the assessor's tenant", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const foreignPortfolioId = f.verdict.globex.portfolioId;

    for (const format of ["json", "pdf"]) {
      const response = await client.get(
        `/portfolios/${foreignPortfolioId}/export`,
        { format },
      );
      expect([403, 404]).toContain(response.status());
    }

    // The same tenant boundary must guard the other direct portfolio routes,
    // not only export.
    const fitgap = await client.post(`/portfolios/${foreignPortfolioId}/fitgap`, {
      vacancy_id: f.fitgap.vacancyId,
    });
    expect([403, 404]).toContain(fitgap.status());

    const regenerate = await client.post(
      `/portfolios/${foreignPortfolioId}/regenerate_fitgap`,
      { vacancy_id: f.fitgap.vacancyId },
    );
    expect([403, 404]).toContain(regenerate.status());

    const showFitgap = await client.get(
      `/portfolios/${foreignPortfolioId}/fitgap/${f.fitgap.vacancyId}`,
    );
    expect([403, 404]).toContain(showFitgap.status());
  });

  test("TC-EXP-010 export requires an existing portfolio", async ({
    request,
  }) => {
    const response = await api(request).get("/portfolios/999999/export", {
      format: "json",
    });
    expect(response.status()).toBe(404);
    expect((await response.json()).errors[0].status).toBe(404);
  });
});

test.describe("EXP — failed verdict regressions", () => {
  for (const format of ["json", "pdf"] as const) {
    test(`TC-EXP-009 export with an unknown vacancy fails clearly (${format})`, async ({
      request,
    }) => {
      const f = fixtures();
      const client = api(request);

      const response = await client.get(
        `/portfolios/${f.fitgap.portfolioId}/export`,
        { format, vacancy_id: 999_999 },
      );

      expect(
        [404, 422],
        `${format} export must reject an unknown vacancy, got HTTP ${response.status()}`,
      ).toContain(response.status());
    });
  }
});
