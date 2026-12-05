import { expect, test } from "@playwright/test";
import { api } from "../../lib/api";
import { fixtures } from "../../lib/fixtures";

test("vacancy form preserves taxonomy skill_id", async ({ page, request }) => {
  const f = fixtures();
  const client = api(request);
  const roleTitle = `${f.prefix} UI taxonomy vacancy`;

  await page.goto("/vacancies/new");
  await page.locator("#role_title").fill(roleTitle);

  await page.getByRole("button", { name: /add skill expectation/i }).click();
  const picker = page.getByRole("dialog");
  await expect(picker).toBeVisible();
  await picker.getByRole("button", { name: f.taxonomy.label }).click();

  await page.getByRole("button", { name: /save vacancy/i }).click();
  await page.waitForURL(/\/vacancies$/);

  const list = await (await client.get("/vacancies", { per_page: 100 })).json();
  const vacancy = list.vacancies.find(
    (candidate: { role_title: string }) => candidate.role_title === roleTitle,
  );
  expect(vacancy, "created vacancy must be visible through the API").toBeTruthy();

  const detail = await (await client.get(`/vacancies/${vacancy.id}`)).json();
  expect(detail.vacancy.skills[0].skill_id).toBe(f.taxonomy.skillId);
});
