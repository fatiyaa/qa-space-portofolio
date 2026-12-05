import { expect, test } from "@playwright/test";
import { api } from "../../lib/api";
import { fixtures } from "../../lib/fixtures";

test("DELETE refuses an assessment that still has sessions and keeps the record", async ({
  request,
}) => {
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
