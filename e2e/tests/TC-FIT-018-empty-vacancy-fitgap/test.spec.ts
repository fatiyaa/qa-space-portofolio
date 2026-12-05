import { expect, test } from "@playwright/test";
import { api } from "../../lib/api";
import { fixtures } from "../../lib/fixtures";

test("a vacancy with no expected skills cannot start a fit/gap report", async ({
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
