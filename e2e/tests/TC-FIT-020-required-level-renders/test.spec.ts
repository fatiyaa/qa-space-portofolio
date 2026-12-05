import { expect, test } from "@playwright/test";
import { fixtures } from "../../lib/fixtures";

test("fit/gap table renders the required level for every comparison row", async ({
  page,
}) => {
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
