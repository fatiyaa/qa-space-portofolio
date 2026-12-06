import { expect, test } from "@playwright/test";
import { api } from "../lib/api";
import { fixtures } from "../lib/fixtures";

test("TC-COV-001 coverage rows are initialized from configured skills", async ({
  request,
}) => {
  const f = fixtures();
  const response = await api(request).get(
    `/sessions/${f.verdict.coverageSessionId}/coverage`,
  );
  expect(response.status()).toBe(200);
  const json = await response.json();
  expect(json.skills).toHaveLength(3);
  expect(json.skills.map((skill: any) => skill.skill_label)).toEqual(
    f.verdict.threeSkillLabels,
  );
  for (const row of json.skills) {
    expect(row.state).toBe("not_yet");
    expect(row.probe_count).toBe(0);
    expect(row.is_discovered).toBe(false);
  }
});
