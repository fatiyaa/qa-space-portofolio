import { expect, test } from "@playwright/test";
import { fixtures } from "../../lib/fixtures";

test("fit/gap marks a skill whose level came from an assessor override", async ({
  page,
}) => {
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
