import { expect, test } from "@playwright/test";
import { api } from "../../lib/api";
import { fixtures } from "../../lib/fixtures";

test("session creation persists and returns candidate name and candidate ID", async ({
  request,
}) => {
  const f = fixtures();
  const client = api(request);

  const created = await client.post(
    `/assessments/${f.inviteAssessmentId}/sessions`,
    { session: { candidate_name: "Budi Santoso", candidate_id: 12345 } },
  );
  expect(created.status()).toBe(201);

  const body = await created.json();
  expect(body.session.candidate_name).toBe("Budi Santoso");
  expect(body.session.candidate_id).toBe(12345);

  const fetched = await client.get(`/sessions/${body.session.id}`);
  const persisted = (await fetched.json()).session;
  expect(persisted.candidate_name).toBe("Budi Santoso");
  expect(persisted.candidate_id).toBe(12345);
});
