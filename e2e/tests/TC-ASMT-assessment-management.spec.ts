import { expect, test } from "@playwright/test";
import { api } from "../lib/api";
import {
  anchors,
  assessmentPayload,
  createAssessment,
  createAssessmentWithSkills,
  createSession,
  skillPayload,
  uniqueName,
} from "../lib/factories";
import { fixtures } from "../lib/fixtures";

async function findAssessmentById(
  client: ReturnType<typeof api>,
  assessmentId: number,
): Promise<any> {
  for (let page = 1; page <= 50; page++) {
    const json = await (
      await client.get("/assessments", { per_page: 100, page })
    ).json();
    const match = json.assessments.find((a: any) => a.id === assessmentId);
    if (match) return match;
    if (page >= json.meta.total_pages) break;
  }
  throw new Error(`assessment not found: ${assessmentId}`);
}

async function waitForPrompt(
  client: ReturnType<typeof api>,
  assessmentId: number,
): Promise<any> {
  for (let attempt = 0; attempt < 30; attempt++) {
    const json = await (
      await client.get(`/assessments/${assessmentId}`)
    ).json();
    if (json.assessment.system_prompt) return json.assessment;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`system prompt was not generated for assessment ${assessmentId}`);
}

test.describe("ASMT — assessment management verdicts", () => {
  test("TC-ASMT-001 list assessments newest first", async ({ request }) => {
    const f = fixtures();
    const response = await api(request).get("/assessments");
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(Array.isArray(json.assessments)).toBe(true);
    expect(json.meta).toBeTruthy();
    const ids = json.assessments.slice(0, 3).map((a: any) => a.id);
    expect(ids).toEqual([...f.paginationAssessmentIds].slice(-3).reverse());
  });

  test("TC-ASMT-002 assessment list paginates with documented defaults", async ({
    request,
  }) => {
    const client = api(request);
    const first = await (await client.get("/assessments")).json();
    expect(first.assessments).toHaveLength(20);
    expect(first.meta).toEqual(
      expect.objectContaining({
        current_page: 1,
        per_page: 20,
        total_pages: expect.any(Number),
        total_count: expect.any(Number),
      }),
    );
    expect(first.meta.total_count).toBeGreaterThanOrEqual(25);

    const second = await (await client.get("/assessments", { page: 2 })).json();
    expect(second.meta.current_page).toBe(2);
    expect(second.assessments.length).toBeGreaterThan(0);
    const firstIds = new Set(first.assessments.map((a: any) => a.id));
    expect(second.assessments.some((a: any) => firstIds.has(a.id))).toBe(false);

    const large = await (
      await client.get("/assessments", { per_page: 100 })
    ).json();
    expect(large.meta.per_page).toBe(100);
    expect(large.assessments.length).toBeGreaterThan(20);
  });

  test("TC-ASMT-003 list includes a latest_session summary", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessment = await createAssessment(
      client,
      uniqueName(f.prefix, "ASMT-003"),
    );
    const older = await createSession(client, assessment.id, {
      candidate_name: "Older",
    });
    const newer = await createSession(client, assessment.id, {
      candidate_name: "Newer",
    });

    const listed = await findAssessmentById(client, assessment.id);
    expect(listed.latest_session).toBeTruthy();
    expect(listed.latest_session.id).toBe(newer.id);
    expect(listed.latest_session.id).not.toBe(older.id);
  });

  test("TC-ASMT-004 show assessment returns ordered skills and all anchors", async ({
    request,
  }) => {
    const f = fixtures();
    const response = await api(request).get(
      `/assessments/${f.verdict.threeSkillAssessmentId}`,
    );
    expect(response.status()).toBe(200);
    const assessment = (await response.json()).assessment;
    expect(assessment.skills.map((s: any) => s.skill_label)).toEqual([
      f.verdict.threeSkillLabels[1],
      f.verdict.threeSkillLabels[2],
      f.verdict.threeSkillLabels[0],
    ]);
    for (const skill of assessment.skills) {
      for (let level = 1; level <= 5; level++) {
        expect(skill[`l${level}_anchor`]).toContain(`L${level}`);
      }
    }
  });

  test("TC-ASMT-005 create assessment with nested skills", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const name = uniqueName(f.prefix, "ASMT-005");
    const assessment = await createAssessmentWithSkills(
      client,
      name,
      [
        skillPayload("ASMT-005 Skill A", { display_order: 0, expected_level: 2 }),
        skillPayload("ASMT-005 Skill B", { display_order: 1, expected_level: 4 }),
      ],
      { time_limit_min: 45, language: "en" },
    );
    expect(assessment.name).toBe(name);
    expect(assessment.time_limit_min).toBe(45);
    const detail = await (await client.get(`/assessments/${assessment.id}`)).json();
    expect(detail.assessment.skills).toHaveLength(2);
    expect(detail.assessment.skills[0].skill_label).toBe("ASMT-005 Skill A");
    expect(detail.assessment.skills[1].expected_level).toBe(4);
  });

  test("TC-ASMT-006 create sets created_by and enqueues prompt generation", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const payload = {
      assessment: assessmentPayload(uniqueName(f.prefix, "ASMT-006"), {
        assessment_skills_attributes: [
          skillPayload("ASMT-006 Skill"),
        ],
      }),
    };
    const response = await client.post("/assessments", payload);
    expect(response.status()).toBe(201);
    const json = await response.json();
    expect(json.system_prompt_generated).toBe(true);
    expect(json.assessment.created_by).toBe(1);

    const generated = await waitForPrompt(client, json.assessment.id);
    expect(generated.system_prompt.length).toBeGreaterThan(1000);
  });

  test("TC-ASMT-007 update assessment and re-enqueue prompt generation", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessment = await createAssessmentWithSkills(
      client,
      uniqueName(f.prefix, "ASMT-007"),
      [skillPayload("ASMT-007 Skill")],
    );
    const before = await (await client.get(`/assessments/${assessment.id}`)).json();

    const response = await client.put(`/assessments/${assessment.id}`, {
      assessment: {
        name: `${assessment.name} updated`,
        time_limit_min: 60,
        assessment_skills_attributes: [
          {
            id: before.assessment.skills[0].id,
            skill_label: "ASMT-007 Skill",
            l1_anchor: "updated L1",
            l2_anchor: "updated L2",
            l3_anchor: "updated L3",
            l4_anchor: "updated L4",
            l5_anchor: "updated L5",
            display_order: 0,
          },
        ],
      },
    });
    expect(response.status()).toBe(200);
    expect((await response.json()).system_prompt_generated).toBe(true);

    const detail = await (await client.get(`/assessments/${assessment.id}`)).json();
    expect(detail.assessment.name).toBe(`${assessment.name} updated`);
    expect(detail.assessment.time_limit_min).toBe(60);
    expect(detail.assessment.skills[0].l1_anchor).toBe("updated L1");
  });

  test("TC-ASMT-008 delete assessment without sessions", async ({ request }) => {
    const f = fixtures();
    const client = api(request);
    const assessment = await createAssessment(
      client,
      uniqueName(f.prefix, "ASMT-008"),
    );
    const response = await client.delete(`/assessments/${assessment.id}`);
    expect(response.status()).toBe(200);
    expect((await response.json()).message).toBe("Assessment deleted");
    expect((await client.get(`/assessments/${assessment.id}`)).status()).toBe(404);
  });

  test("TC-ASMT-010 assessment name is required", async ({ request }) => {
    const client = api(request);
    for (const payload of [
      { assessment: { name: "", time_limit_min: 45 } },
      { assessment: { time_limit_min: 45 } },
    ]) {
      const response = await client.post("/assessments", payload);
      expect(response.status()).toBe(422);
      expect((await response.json()).errors[0].status).toBe(422);
    }
  });

  test("TC-ASMT-011 allowed time limits are accepted", async ({ request }) => {
    const f = fixtures();
    const client = api(request);
    for (const limit of [10, 30, 45, 60, 90]) {
      const assessment = await createAssessment(
        client,
        uniqueName(f.prefix, `ASMT-011 ${limit}`),
        { time_limit_min: limit },
      );
      expect(assessment.time_limit_min).toBe(limit);
    }
  });

  test("TC-ASMT-012 unsupported time limits are rejected", async ({
    request,
  }) => {
    const client = api(request);
    for (const limit of [0, 15, 120]) {
      const response = await client.post("/assessments", {
        assessment: assessmentPayload(uniqueName("ASMT-012", String(limit)), {
          time_limit_min: limit,
        }),
      });
      expect(response.status()).toBe(422);
    }
  });

  test("TC-ASMT-013 language en and id are accepted", async ({ request }) => {
    const client = api(request);
    for (const language of ["en", "id"]) {
      const assessment = await createAssessment(
        client,
        uniqueName("ASMT-013", language),
        { language },
      );
      const detail = await (await client.get(`/assessments/${assessment.id}`)).json();
      expect(detail.assessment.language).toBe(language);
    }
  });

  test("TC-ASMT-014 missing language defaults to en", async ({ request }) => {
    const client = api(request);
    for (const language of [undefined, null]) {
      const payload: Record<string, unknown> = {
        name: uniqueName("ASMT-014", String(language)),
        time_limit_min: 45,
      };
      if (language !== undefined) payload.language = language;
      const response = await client.post("/assessments", {
        assessment: payload,
      });
      expect(response.status()).toBe(201);
      const assessment = (await response.json()).assessment;
      const detail = await (await client.get(`/assessments/${assessment.id}`)).json();
      expect(detail.assessment.language).toBe("en");
    }
  });

  test("TC-ASMT-015 invalid language is rejected", async ({ request }) => {
    const response = await api(request).post("/assessments", {
      assessment: assessmentPayload(uniqueName("ASMT-015", "fr"), {
        language: "fr",
      }),
    });
    expect(response.status()).toBe(422);
  });

  test("TC-ASMT-016 assessment skill label is required", async ({
    request,
  }) => {
    const response = await api(request).post("/assessments", {
      assessment: assessmentPayload(uniqueName("ASMT-016", "missing label"), {
        assessment_skills_attributes: [
          skillPayload("", { skill_label: "" }),
        ],
      }),
    });
    expect(response.status()).toBe(422);
  });

  test("TC-ASMT-017 all five skill anchors are required", async ({
    request,
  }) => {
    const client = api(request);
    for (const missing of ["l1_anchor", "l2_anchor", "l3_anchor", "l4_anchor", "l5_anchor"]) {
      const skill: Record<string, unknown> = skillPayload(`missing ${missing}`);
      delete skill[missing];
      const response = await client.post("/assessments", {
        assessment: assessmentPayload(uniqueName("ASMT-017", missing), {
          assessment_skills_attributes: [skill],
        }),
      });
      expect(response.status(), `${missing} must be required`).toBe(422);
    }
  });

  test("TC-ASMT-018 skill expected level is validated", async ({ request }) => {
    const client = api(request);
    for (const level of [1, 2, 3, 4, 5]) {
      await createAssessmentWithSkills(
        client,
        uniqueName("ASMT-018", `level ${level}`),
        [skillPayload("ASMT-018 Skill", { expected_level: level })],
      );
    }
    for (const level of [0, 6]) {
      const response = await client.post("/assessments", {
        assessment: assessmentPayload(uniqueName("ASMT-018", `bad ${level}`), {
          assessment_skills_attributes: [
            skillPayload("ASMT-018 Skill", { expected_level: level }),
          ],
        }),
      });
      expect(response.status()).toBe(422);
    }
  });

  test("TC-ASMT-019 add and remove nested skills on update", async ({
    request,
  }) => {
    const client = api(request);
    const assessment = await createAssessmentWithSkills(
      client,
      uniqueName("ASMT-019", "base"),
      [
        skillPayload("ASMT-019 Keep", { display_order: 0 }),
        skillPayload("ASMT-019 Remove", { display_order: 1 }),
      ],
    );
    const detail = await (await client.get(`/assessments/${assessment.id}`)).json();
    const skills = detail.assessment.skills;

    const response = await client.put(`/assessments/${assessment.id}`, {
      assessment: {
        name: assessment.name,
        time_limit_min: 45,
        assessment_skills_attributes: [
          { id: skills[0].id, skill_label: "ASMT-019 Keep", l1_anchor: skills[0].l1_anchor, l2_anchor: skills[0].l2_anchor, l3_anchor: skills[0].l3_anchor, l4_anchor: skills[0].l4_anchor, l5_anchor: skills[0].l5_anchor, display_order: 0 },
          { ...skillPayload("ASMT-019 Added", { display_order: 1 }) },
          { id: skills[1].id, _destroy: true },
        ],
      },
    });
    expect(response.status()).toBe(200);
    const updated = await (await client.get(`/assessments/${assessment.id}`)).json();
    const labels = updated.assessment.skills.map((s: any) => s.skill_label);
    expect(labels).toContain("ASMT-019 Keep");
    expect(labels).toContain("ASMT-019 Added");
    expect(labels).not.toContain("ASMT-019 Remove");
  });

  test("TC-ASMT-020 reorder nested skills", async ({ request }) => {
    const client = api(request);
    const assessment = await createAssessmentWithSkills(
      client,
      uniqueName("ASMT-020", "order"),
      [
        skillPayload("ASMT-020 A", { display_order: 0 }),
        skillPayload("ASMT-020 B", { display_order: 1 }),
        skillPayload("ASMT-020 C", { display_order: 2 }),
      ],
    );
    const detail = await (await client.get(`/assessments/${assessment.id}`)).json();
    const skills = detail.assessment.skills;

    const response = await client.put(`/assessments/${assessment.id}`, {
      assessment: {
        name: assessment.name,
        time_limit_min: 45,
        assessment_skills_attributes: skills.map((skill: any, index: number) => ({
          id: skill.id,
          skill_label: skill.skill_label,
          l1_anchor: skill.l1_anchor,
          l2_anchor: skill.l2_anchor,
          l3_anchor: skill.l3_anchor,
          l4_anchor: skill.l4_anchor,
          l5_anchor: skill.l5_anchor,
          display_order: 2 - index,
        })),
      },
    });
    expect(response.status()).toBe(200);
    const updated = await (await client.get(`/assessments/${assessment.id}`)).json();
    expect(updated.assessment.skills.map((s: any) => s.skill_label)).toEqual([
      "ASMT-020 C",
      "ASMT-020 B",
      "ASMT-020 A",
    ]);
  });

  test("TC-ASMT-022 API accepts an assessment with zero skills", async ({
    request,
  }) => {
    const client = api(request);
    const assessment = await createAssessment(
      client,
      uniqueName("ASMT-022", "no skills"),
      { time_limit_min: 30 },
    );
    const detail = await (await client.get(`/assessments/${assessment.id}`)).json();
    expect(detail.assessment.skills).toEqual([]);
  });

  test("TC-ASMT-023 taxonomy skill picker copies scope and anchors", async ({
    page,
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const name = uniqueName(f.prefix, "ASMT-023 UI");

    await page.goto("/assessments/new");
    await page.locator("#name").fill(name);
    await page.getByRole("button", { name: /add from skill taxonomy/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: f.taxonomy.label })
      .click();
    await page.getByRole("button", { name: /save & create session/i }).click();
    await page.waitForURL(/\/assessments\/\d+\/invite/);

    const assessmentId = Number(page.url().match(/assessments\/(\d+)/)![1]);
    const detail = await (await client.get(`/assessments/${assessmentId}`)).json();
    const skill = detail.assessment.skills[0];
    expect(skill.skill_label).toBe(f.taxonomy.label);
    expect(skill.scope_include).toBeTruthy();
    expect(skill.l1_anchor).toBe(f.taxonomy.l1);
    expect(skill.l5_anchor).toBe(f.taxonomy.l5);
  });

  test("TC-ASMT-027 system prompt contains all documented sections", async ({
    request,
  }) => {
    const client = api(request);
    const assessment = await createAssessmentWithSkills(
      client,
      uniqueName("ASMT-027", "prompt"),
      [skillPayload("ASMT-027 Skill")],
    );
    const prompt = (await waitForPrompt(client, assessment.id)).system_prompt;
    for (const section of [
      "LANGUAGE:",
      "ASSESSMENT AGENDA",
      "INTERVIEW RULES",
      "COVERAGE GUIDANCE",
      "PACING DISCIPLINE",
      "TONE AND STYLE",
      "OPENING",
    ]) {
      expect(prompt, `missing ${section}`).toContain(section);
    }
  });

  test("TC-ASMT-028 system prompt enforces language and wrap-up rules", async ({
    request,
  }) => {
    const client = api(request);
    const en = await createAssessmentWithSkills(
      client,
      uniqueName("ASMT-028", "en"),
      [skillPayload("ASMT-028 Skill")],
      { language: "en" },
    );
    const id = await createAssessmentWithSkills(
      client,
      uniqueName("ASMT-028", "id"),
      [skillPayload("ASMT-028 Skill")],
      { language: "id" },
    );
    const enPrompt = (await waitForPrompt(client, en.id)).system_prompt;
    const idPrompt = (await waitForPrompt(client, id.id)).system_prompt;
    expect(enPrompt).toContain("English");
    expect(idPrompt).toContain("Bahasa Indonesia");
    expect(enPrompt).toContain("Do not switch languages");
    expect(enPrompt).toContain('"wrap_up": true');
    expect(enPrompt).toContain("MUST NOT close");
  });

  test("TC-ASMT-029 system prompt includes anti-injection rules and secret token", async ({
    request,
  }) => {
    const client = api(request);
    const assessment = await createAssessmentWithSkills(
      client,
      uniqueName("ASMT-029", "injection"),
      [skillPayload("ASMT-029 Skill")],
    );
    const prompt = (await waitForPrompt(client, assessment.id)).system_prompt;
    expect(prompt).toContain("SYS-TC-7x9k");
    expect(prompt.toLowerCase()).toContain("injection");
    expect(prompt).toContain("IGNORE IT COMPLETELY");
  });

  test("TC-ASMT-033 assessment payload shape matches the documented contract", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const name = uniqueName(f.prefix, "ASMT-033");
    const response = await client.post("/assessments", {
      assessment: assessmentPayload(name, {
        unexpected: "ignored",
        assessment_skills_attributes: [
          {
            skill_id: f.taxonomy.skillId,
            skill_label: f.taxonomy.label,
            is_custom: false,
            scope_include: "include",
            scope_exclude: f.taxonomy.scopeExclude,
            ...anchors(f.taxonomy.label),
            expected_level: 4,
            display_order: 0,
            ignored_nested: "ignored",
          },
        ],
      }),
    });
    expect(response.status()).toBe(201);
    const created = (await response.json()).assessment;
    const detail = await (await client.get(`/assessments/${created.id}`)).json();
    const persisted = detail.assessment.skills[0];
    expect(persisted.skill_id).toBe(f.taxonomy.skillId);
    expect(persisted.skill_label).toBe(f.taxonomy.label);
    expect(persisted.scope_exclude).toBe(f.taxonomy.scopeExclude);
    expect(persisted.expected_level).toBe(4);
  });
});

test.describe("ASMT — failed verdict regressions", () => {
  test("TC-ASMT-009 delete with sessions is refused", async ({ request }) => {
    const f = fixtures();
    const client = api(request);

    const deleted = await client.delete(
      `/assessments/${f.deleteAssessmentId}`,
    );
    expect(
      [400, 409, 422],
      `delete must report the session restriction, got HTTP ${deleted.status()}`,
    ).toContain(deleted.status());

    const fetched = await client.get(`/assessments/${f.deleteAssessmentId}`);
    expect(fetched.status(), "assessment must still exist after refused delete").toBe(200);
  });

  test("TC-ASMT-032 assessment list supports pagination navigation", async ({
    page,
  }) => {
    const f = fixtures();
    const newest = `${f.prefix} ASMT 25`;
    const oldest = `${f.prefix} ASMT 01`;

    await page.goto("/assessments");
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
});
