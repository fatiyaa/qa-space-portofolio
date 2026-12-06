import { expect, test } from "@playwright/test";
import { api } from "../lib/api";
import { body } from "../lib/factories";
import { fixtures } from "../lib/fixtures";

test.describe("TAX — skill taxonomy verdicts", () => {
  test("TC-TAX-001 list taxonomy skills ordered by skill_id", async ({
    request,
  }) => {
    const response = await api(request).get("/skill_taxonomies");
    expect(response.status()).toBe(200);
    const json = await body(response);
    expect(Array.isArray(json.skill_taxonomies)).toBe(true);
    expect(json.skill_taxonomies.length).toBeGreaterThan(0);
    const ids = json.skill_taxonomies.map((s: any) => s.skill_id);
    expect(ids).toEqual([...ids].sort());
    for (const skill of json.skill_taxonomies) {
      expect(skill).toEqual(
        expect.objectContaining({
          skill_id: expect.any(String),
          skill_label: expect.any(String),
          category: expect.any(String),
          scope_include: expect.anything(),
          scope_exclude: expect.anything(),
          l1_anchor: expect.any(String),
          l2_anchor: expect.any(String),
          l3_anchor: expect.any(String),
          l4_anchor: expect.any(String),
          l5_anchor: expect.any(String),
        }),
      );
    }
  });

  test("TC-TAX-002 filter taxonomy by category", async ({ request }) => {
    const client = api(request);
    const all = await body(await client.get("/skill_taxonomies"));
    const engineering = await body(
      await client.get("/skill_taxonomies", { category: "engineering" }),
    );
    expect(engineering.skill_taxonomies.length).toBeGreaterThan(0);
    expect(engineering.skill_taxonomies.length).toBeLessThan(
      all.skill_taxonomies.length,
    );
    for (const skill of engineering.skill_taxonomies) {
      expect(skill.category).toBe("engineering");
    }
  });

  test("TC-TAX-003 unknown category returns an empty list", async ({
    request,
  }) => {
    const response = await api(request).get("/skill_taxonomies", {
      category: "does-not-exist",
    });
    expect(response.status()).toBe(200);
    expect((await body(response)).skill_taxonomies).toEqual([]);
  });

  test("TC-TAX-004 show one taxonomy skill", async ({ request }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/skill_taxonomies/${f.taxonomy.skillId}`,
    );
    expect(response.status()).toBe(200);
    const skill = (await body(response)).skill;
    expect(skill.skill_id).toBe(f.taxonomy.skillId);
    expect(skill.skill_label).toBe(f.taxonomy.label);
    expect(skill.scope_exclude).toBe(f.taxonomy.scopeExclude);
    expect(skill.l1_anchor).toBe(f.taxonomy.l1);
    expect(skill.l3_anchor).toBe(f.taxonomy.l3);
    expect(skill.l5_anchor).toBe(f.taxonomy.l5);
  });

  test("TC-TAX-005 unknown taxonomy skill returns 404", async ({
    request,
  }) => {
    const response = await api(request).get("/skill_taxonomies/SK-UNKNOWN");
    expect(response.status()).toBe(404);
    const json = await body(response);
    expect(json.errors[0].status).toBe(404);
    expect(json.errors[0].message).toBeTruthy();
  });

  test("TC-TAX-006 taxonomy write routes do not exist", async ({
    request,
  }) => {
    const client = api(request);
    const responses = [
      await client.post("/skill_taxonomies", { skill: { skill_label: "x" } }),
      await client.put("/skill_taxonomies/SK-ENG-001", {
        skill: { skill_label: "x" },
      }),
      await client.delete("/skill_taxonomies/SK-ENG-001"),
    ];
    for (const response of responses) {
      expect([404, 405]).toContain(response.status());
    }
  });

  test("TC-TAX-007 seed creates 22 pilot skills", async ({ request }) => {
    const json = await body(await api(request).get("/skill_taxonomies"));
    expect(json.skill_taxonomies).toHaveLength(22);
    expect(new Set(json.skill_taxonomies.map((s: any) => s.category))).toEqual(
      new Set(["engineering", "soft_skills", "product_process"]),
    );
  });

  test("TC-TAX-008 skill picker searches labels and copies taxonomy data", async ({
    page,
  }) => {
    const f = fixtures();
    await page.goto("/assessments/new");
    await page.getByRole("button", { name: /add from skill taxonomy/i }).click();
    const picker = page.getByRole("dialog");
    await expect(picker).toBeVisible();
    await picker.getByPlaceholder("Search skills...").fill("React");
    await picker.getByRole("button", { name: f.taxonomy.label }).click();

    await expect(page.getByText(f.taxonomy.label).first()).toBeVisible();
    await page.getByRole("button", { name: /show l1–l5 anchors/i }).click();
    await expect(page.getByText(f.taxonomy.l1)).toBeVisible();
    await expect(page.getByText(f.taxonomy.l5)).toBeVisible();
  });
});

test.describe("TAX — failed verdict regressions", () => {
  test("TC-TAX-009 selecting a taxonomy skill preserves skill_id and scope_exclude", async ({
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
});
