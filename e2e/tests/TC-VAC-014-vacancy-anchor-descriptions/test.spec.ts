import { expect, test } from "@playwright/test";
import { api } from "../../lib/api";
import { fixtures } from "../../lib/fixtures";

test("vacancy form shows the taxonomy anchor for the selected expected level", async ({
  page,
  request,
}) => {
  const f = fixtures();
  const client = api(request);
  const roleTitle = `${f.prefix} UI anchor vacancy`;

  await page.goto("/vacancies/new");
  await page.locator("#role_title").fill(roleTitle);

  await page.getByRole("button", { name: /add skill expectation/i }).click();
  const picker = page.getByRole("dialog");
  await expect(picker).toBeVisible();
  await picker.getByRole("button", { name: f.taxonomy.label }).click();

  await expect(
    page.getByText(f.taxonomy.l3),
    "the L3 anchor must be shown for the default L3 selection",
  ).toBeVisible();

  await page.locator('label[for="level-5"]').click();
  await expect(
    page.getByText(f.taxonomy.l5),
    "changing to L5 must show the L5 anchor",
  ).toBeVisible();

  await page.getByRole("button", { name: /save vacancy/i }).click();
  await page.waitForURL(/\/vacancies$/);

  const list = await (await client.get("/vacancies", { per_page: 100 })).json();
  const vacancy = list.vacancies.find(
    (candidate: { role_title: string }) => candidate.role_title === roleTitle,
  );
  expect(vacancy).toBeTruthy();

  const detail = await (await client.get(`/vacancies/${vacancy.id}`)).json();
  const skill = detail.vacancy.skills[0];
  expect(skill.expected_level, "selected level must persist").toBe(5);
  expect(skill.l5_anchor, "anchor reference must remain available after save").toBe(
    f.taxonomy.l5,
  );
});
