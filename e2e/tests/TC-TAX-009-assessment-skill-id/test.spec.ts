import { expect, test } from "@playwright/test";
import { api } from "../../lib/api";
import { fixtures } from "../../lib/fixtures";

test("selecting a taxonomy skill in the assessment form preserves skill_id and scope_exclude", async ({
  page,
  request,
}) => {
  const f = fixtures();
  const client = api(request);
  const name = `${f.prefix} UI taxonomy assessment`;

  await page.goto("/assessments/new");
  await page.locator("#name").fill(name);

  await page.getByRole("button", { name: /add from skill taxonomy/i }).click();
  const picker = page.getByRole("dialog");
  await expect(picker).toBeVisible();
  await picker.getByRole("button", { name: f.taxonomy.label }).click();

  await page.getByRole("button", { name: /save & create session/i }).click();
  await page.waitForURL(/\/assessments\/\d+\/invite/);

  const match = page.url().match(/assessments\/(\d+)\//);
  expect(match, "assessment create must navigate to its invite page").not.toBeNull();

  const response = await client.get(`/assessments/${match![1]}`);
  const { assessment } = await response.json();
  const skill = assessment.skills[0];

  expect(skill.skill_id, "taxonomy skill_id must survive the picker").toBe(
    f.taxonomy.skillId,
  );
  expect(skill.scope_exclude, "taxonomy scope_exclude must be copied").toBe(
    f.taxonomy.scopeExclude,
  );
});
