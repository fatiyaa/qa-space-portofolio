import { expect, test } from "@playwright/test";
import { api } from "../../lib/api";
import { fixtures } from "../../lib/fixtures";

for (const format of ["json", "pdf"] as const) {
  test(`export with an unknown vacancy fails clearly (${format})`, async ({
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
