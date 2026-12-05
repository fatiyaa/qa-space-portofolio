import { expect, test } from "@playwright/test";
import { api } from "../../lib/api";
import { fixtures } from "../../lib/fixtures";

test("assessments are tenant-scoped: a foreign assessment is not readable", async ({
  request,
}) => {
  const f = fixtures();
  const client = api(request);

  const foreign = await client.get(`/assessments/${f.foreignAssessmentId}`);
  expect(
    foreign.status(),
    "a record from another tenant must be reported as not found",
  ).toBe(404);

  const body = await foreign.text();
  expect(body).not.toContain("FOREIGN assessment");

  // Positive control: our own tenant record is still readable.
  const own = await client.get(`/assessments/${f.deleteAssessmentId}`);
  expect(own.status()).toBe(200);
});
