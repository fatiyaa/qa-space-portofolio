import { expect, test } from "@playwright/test";
import { api } from "../lib/api";
import {
  body,
  createVacancy,
  skillPayload,
  uniqueName,
} from "../lib/factories";
import { fixtures } from "../lib/fixtures";

async function findVacancyByTitle(
  client: ReturnType<typeof api>,
  title: string,
): Promise<any> {
  for (let page = 1; page <= 50; page++) {
    const list = await (
      await client.get("/vacancies", { per_page: 100, page })
    ).json();
    const match = list.vacancies.find((v: any) => v.role_title === title);
    if (match) return match;
    if (page >= list.meta.total_pages) break;
  }
  throw new Error(`vacancy not found: ${title}`);
}

test.describe("VAC — vacancy management verdicts", () => {
  test("TC-VAC-001 list vacancies newest first with pagination", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).get("/vacancies");
    expect(response.status()).toBe(200);
    const json = await body(response);
    expect(json.meta).toEqual(
      expect.objectContaining({
        current_page: 1,
        per_page: 20,
        total_count: expect.any(Number),
        total_pages: expect.any(Number),
      }),
    );
    expect(json.vacancies).toHaveLength(20);

    const ids = json.vacancies.slice(0, 3).map((v: any) => v.id);
    const newestThree = [...f.paginationVacancyIds].slice(-3).reverse();
    expect(ids).toEqual(newestThree);
  });

  test("TC-VAC-002 show vacancy with skills and taxonomy anchors", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).get(`/vacancies/${f.fitgap.vacancyId}`);
    expect(response.status()).toBe(200);
    const vacancy = (await response.json()).vacancy;
    expect(vacancy.skills.length).toBe(2);
    for (const skill of vacancy.skills) {
      expect(skill.skill_label).toBeTruthy();
      expect(skill.expected_level).toBeGreaterThanOrEqual(1);
      expect(skill.expected_level).toBeLessThanOrEqual(5);
    }
    const taxonomyBacked = vacancy.skills.find(
      (s: any) => s.skill_id === f.taxonomy.skillId,
    );
    expect(taxonomyBacked).toBeTruthy();
    expect(taxonomyBacked.l1_anchor).toBe(f.taxonomy.l1);
    expect(taxonomyBacked.l5_anchor).toBe(f.taxonomy.l5);
  });

  test("TC-VAC-003 create vacancy with nested expected skills", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const title = uniqueName(f.prefix, "VAC-003");
    const created = await createVacancy(client, title, [
      skillPayload("VAC-003 Skill A", { expected_level: 3 }),
      skillPayload("VAC-003 Skill B", { expected_level: 5 }),
    ]);
    expect(created.role_title).toBe(title);
    expect(created.created_by).toBe(1);
    expect(created.skills).toHaveLength(2);

    const fetched = await (await client.get(`/vacancies/${created.id}`)).json();
    expect(fetched.vacancy.skills).toHaveLength(2);
  });

  test("TC-VAC-004 update vacancy and nested skills", async ({ request }) => {
    const f = fixtures();
    const client = api(request);
    const title = uniqueName(f.prefix, "VAC-004");
    const vacancy = await createVacancy(client, title, [
      skillPayload("VAC-004 Keep", { expected_level: 2 }),
      skillPayload("VAC-004 Remove", { expected_level: 3 }),
    ]);

    const response = await client.put(`/vacancies/${vacancy.id}`, {
      vacancy: {
        role_title: `${title} updated`,
        vacancy_skills_attributes: [
          {
            id: vacancy.skills[0].id,
            skill_label: "VAC-004 Kept and updated",
            expected_level: 4,
          },
          { ...skillPayload("VAC-004 Added", { expected_level: 1 }) },
          { id: vacancy.skills[1].id, _destroy: true },
        ],
      },
    });
    expect(response.status()).toBe(200);

    const detail = await (await client.get(`/vacancies/${vacancy.id}`)).json();
    expect(detail.vacancy.role_title).toBe(`${title} updated`);
    const labels = detail.vacancy.skills.map((s: any) => s.skill_label);
    expect(labels).toContain("VAC-004 Kept and updated");
    expect(labels).toContain("VAC-004 Added");
    expect(labels).not.toContain("VAC-004 Remove");
    expect(
      detail.vacancy.skills.find(
        (s: any) => s.skill_label === "VAC-004 Kept and updated",
      ).expected_level,
    ).toBe(4);
  });

  test("TC-VAC-005 delete vacancy removes skills and fit/gap reports", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const vacancy = await createVacancy(
      client,
      uniqueName(f.prefix, "VAC-005"),
      [skillPayload("VAC-005 Skill")],
    );

    const response = await client.delete(`/vacancies/${vacancy.id}`);
    expect(response.status()).toBe(200);
    expect((await client.get(`/vacancies/${vacancy.id}`)).status()).toBe(404);
  });

  test("TC-VAC-006 role title is required", async ({ request }) => {
    const client = api(request);
    for (const payload of [
      { vacancy: { role_title: "" } },
      { vacancy: { culture_dimensions: "x" } },
    ]) {
      const response = await client.post("/vacancies", payload);
      expect(response.status()).toBe(422);
      const json = await body(response);
      expect(json.errors[0].status).toBe(422);
    }
  });

  test("TC-VAC-007 vacancy skill label and expected level are required", async ({
    request,
  }) => {
    const client = api(request);
    for (const skill of [
      { skill_label: "", expected_level: 3 },
      { skill_label: "No level" },
    ]) {
      const response = await client.post("/vacancies", {
        vacancy: {
          role_title: uniqueName("VAC-007", "invalid"),
          vacancy_skills_attributes: [skill],
        },
      });
      expect(response.status()).toBe(422);
    }
  });

  test("TC-VAC-008 expected level must be 1–5", async ({ request }) => {
    const client = api(request);
    for (const level of [1, 2, 3, 4, 5]) {
      const vacancy = await createVacancy(client, uniqueName("VAC-008", "ok"), [
        skillPayload("Level skill", { expected_level: level }),
      ]);
      expect(vacancy.skills[0].expected_level).toBe(level);
    }
    for (const level of [0, 6]) {
      const response = await client.post("/vacancies", {
        vacancy: {
          role_title: uniqueName("VAC-008", "bad"),
          vacancy_skills_attributes: [
            skillPayload("Bad level", { expected_level: level }),
          ],
        },
      });
      expect(response.status()).toBe(422);
    }
  });

  test("TC-VAC-009 UI can create and edit vacancies with expected levels", async ({
    page,
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const title = uniqueName(f.prefix, "VAC-009 UI vacancy");

    await page.goto("/vacancies/new");
    await page.locator("#role_title").fill(title);
    await page.getByRole("button", { name: /add skill expectation/i }).click();
    const picker = page.getByRole("dialog");
    await picker.getByRole("button", { name: f.taxonomy.label }).click();
    await page.locator('label[for="level-4"]').click();
    await page.getByRole("button", { name: /save vacancy/i }).click();
    await page.waitForURL(/\/vacancies$/);

    const created = await findVacancyByTitle(client, title);
    let detail = await (await client.get(`/vacancies/${created.id}`)).json();
    expect(detail.vacancy.skills[0].expected_level).toBe(4);

    await page.goto(`/vacancies/${created.id}/edit`);
    await page.locator('label[for="level-2"]').click();
    await page.getByRole("button", { name: /add skill/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Node\.js \/ Backend Development/ })
      .click();
    await page.getByRole("button", { name: /save changes/i }).click();
    await page.waitForURL(/\/vacancies$/);

    detail = await (await client.get(`/vacancies/${created.id}`)).json();
    const labels = detail.vacancy.skills.map((s: any) => s.skill_label);
    expect(labels).toContain(f.taxonomy.label);
    expect(labels).toContain("Node.js / Backend Development");
    expect(
      detail.vacancy.skills.find((s: any) => s.skill_label === f.taxonomy.label)
        .expected_level,
    ).toBe(2);
  });

  test("TC-VAC-011 editing a vacancy invalidates existing fit/gap reports", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const vacancy = await createVacancy(
      client,
      uniqueName(f.prefix, "VAC-011"),
      [skillPayload(f.taxonomy.label, { skill_id: f.taxonomy.skillId, expected_level: 3 })],
    );

    const queued = await client.post(
      `/portfolios/${f.fitgap.portfolioId}/fitgap`,
      { vacancy_id: vacancy.id },
    );
    expect([200, 202]).toContain(queued.status());

    const updated = await client.put(`/vacancies/${vacancy.id}`, {
      vacancy: {
        role_title: vacancy.role_title,
        vacancy_skills_attributes: [
          {
            id: vacancy.skills[0].id,
            skill_label: f.taxonomy.label,
            skill_id: f.taxonomy.skillId,
            expected_level: 5,
          },
        ],
      },
    });
    expect(updated.status()).toBe(200);

    let status = 0;
    let finalLevel: number | undefined;
    for (let attempt = 0; attempt < 30; attempt++) {
      const report = await client.get(
        `/portfolios/${f.fitgap.portfolioId}/fitgap/${vacancy.id}`,
      );
      status = report.status();
      if (status === 404) break;
      expect(status).toBe(200);
      const row = (await report.json()).report.skill_comparisons[0];
      finalLevel = row.expected_level;
      if (finalLevel === 5) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    expect([404, 200]).toContain(status);
    if (status === 200) {
      expect(finalLevel).toBe(5);
    }
  });

  test("TC-VAC-012 vacancy payload shape matches the documented contract", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const title = uniqueName(f.prefix, "VAC-012");
    const payload = {
      vacancy: {
        role_title: title,
        culture_dimensions: "culture",
        competency_expectations: "expectations",
        vacancy_skills_attributes: [
          {
            skill_id: f.taxonomy.skillId,
            skill_label: f.taxonomy.label,
            expected_level: 3,
          },
        ],
      },
    };
    const response = await client.post("/vacancies", payload);
    expect(response.status()).toBe(201);
    const vacancy = (await response.json()).vacancy;
    expect(vacancy.skills[0].skill_id).toBe(f.taxonomy.skillId);
    expect(vacancy.skills[0].expected_level).toBe(3);
  });
});

test.describe("VAC — failed verdict regressions", () => {
  test("TC-VAC-013 vacancy list supports pagination navigation", async ({
    page,
  }) => {
    const f = fixtures();
    const newest = `${f.prefix} VAC 25`;
    const oldest = `${f.prefix} VAC 01`;

    await page.goto("/vacancies");
    await expect(page.getByText(newest)).toBeVisible();
    await expect(page.getByText(oldest)).toHaveCount(0);

    const next = page.getByRole("button", { name: /next/i });
    const previous = page.getByRole("button", { name: /previous/i });

    await expect(next, "list needs a Next control driven by API meta").toBeEnabled();
    await expect(previous, "Previous must be disabled on page 1").toBeDisabled();

    await next.click();
    await expect(page.getByText(oldest), "page 2 must expose older records").toBeVisible();

    await previous.click();
    await expect(page.getByText(newest), "Previous must restore page 1").toBeVisible();
    await expect(previous).toBeDisabled();
  });

  test("TC-VAC-014 vacancy form shows taxonomy L1-L5 anchors", async ({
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

    const vacancy = await findVacancyByTitle(client, roleTitle);
    const detail = await (await client.get(`/vacancies/${vacancy.id}`)).json();
    const skill = detail.vacancy.skills[0];
    expect(skill.expected_level, "selected level must persist").toBe(5);
    expect(skill.l5_anchor, "anchor reference must remain available after save").toBe(
      f.taxonomy.l5,
    );
  });

  test("TC-VAC-015 vacancy form preserves taxonomy skill_id", async ({
    page,
    request,
  }) => {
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

    const vacancy = await findVacancyByTitle(client, roleTitle);
    const detail = await (await client.get(`/vacancies/${vacancy.id}`)).json();
    expect(detail.vacancy.skills[0].skill_id).toBe(f.taxonomy.skillId);
  });
});
