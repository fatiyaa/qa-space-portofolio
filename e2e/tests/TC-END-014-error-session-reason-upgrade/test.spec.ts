import { expect, test } from "@playwright/test";
import { api } from "../../lib/api";
import { fixtures } from "../../lib/fixtures";

test("re-ending an errored session as assessor upgrades the end reason", async ({
  request,
}) => {
  const f = fixtures();
  const client = api(request);

  const response = await client.post(
    `/sessions/${f.errorSessionId}/end_session`,
    { session: { reason: "manual_assessor" } },
  );
  expect(
    response.status(),
    "the documented error -> manual_assessor upgrade must be accepted",
  ).toBe(200);

  const { session } = await response.json();
  expect(session.status).toBe("ended");
  expect(session.end_reason).toBe("manual_assessor");

  const fetched = await client.get(`/sessions/${f.errorSessionId}`);
  const persisted = (await fetched.json()).session;
  expect(persisted.end_reason).toBe("manual_assessor");
});
