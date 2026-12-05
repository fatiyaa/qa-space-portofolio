import { expect, test } from "@playwright/test";
import { api } from "../../lib/api";
import { fixtures } from "../../lib/fixtures";

test("invite URL is built from the configured web base URL and loads", async ({
  page,
  request,
}) => {
  const f = fixtures();
  const client = api(request);

  const created = await client.post(
    `/assessments/${f.inviteAssessmentId}/sessions`,
    { session: { candidate_name: "Invite Fixture Candidate" } },
  );
  expect(created.status()).toBe(201);

  const { invite_url: inviteUrl } = await created.json();
  expect(
    inviteUrl,
    `invite_url must point at the web app (${f.webUrl}), got ${inviteUrl}`,
  ).toMatch(new RegExp(`^${f.webUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/interview/`));

  const response = await page.goto(inviteUrl);
  expect(response?.status(), "invite link must load the candidate page").toBe(200);
});
