import { expect, test } from "@playwright/test";
import { api } from "../../lib/api";
import { fixtures } from "../../lib/fixtures";

test("ending a session returns and persists status, reason, ended_at and duration", async ({
  request,
}) => {
  const f = fixtures();
  const client = api(request);

  const ended = await client.post(`/sessions/${f.activeSessionId}/end_session`, {
    session: { reason: "manual_assessor" },
  });
  expect(ended.status()).toBe(200);

  const { session } = await ended.json();
  expect(session.status).toBe("ended");
  expect(session.end_reason).toBe("manual_assessor");
  expect(session.ended_at, "end response must include ended_at").toBeTruthy();

  const elapsed =
    (Date.parse(session.ended_at) - Date.parse(session.started_at)) / 1000;
  expect(
    Math.abs(session.duration_seconds - elapsed),
    "duration_seconds must equal the elapsed time between start and end",
  ).toBeLessThanOrEqual(2);
  expect(session.duration_seconds).toBeGreaterThan(0);

  const fetched = await client.get(`/sessions/${f.activeSessionId}`);
  const persisted = (await fetched.json()).session;
  expect(persisted.status).toBe("ended");
  expect(persisted.end_reason).toBe("manual_assessor");
  expect(persisted.ended_at).toBeTruthy();
  expect(persisted.duration_seconds).toEqual(session.duration_seconds);
});
