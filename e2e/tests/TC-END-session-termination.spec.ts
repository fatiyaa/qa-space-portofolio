import { expect, test } from "@playwright/test";
import { api } from "../lib/api";
import {
  createAssessment,
  createSession,
  endSession,
  uniqueName,
} from "../lib/factories";
import { fixtures, type Fixtures } from "../lib/fixtures";
import { API_URL } from "../lib/env";

async function assessmentWithSession(
  client: ReturnType<typeof api>,
  f: Fixtures,
  label: string,
  sessionData: Record<string, unknown> = {},
) {
  const assessment = await createAssessment(
    client,
    uniqueName(f.prefix, label),
  );
  const session = await createSession(client, assessment.id, sessionData);
  return { assessment, session };
}

test.describe("END — session termination verdicts", () => {
  test("TC-END-001 assessor ends a session with an explicit reason", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const { session } = await assessmentWithSession(client, f, "END-001");

    const response = await endSession(client, session.id, "all_covered");
    expect(response.status()).toBe(200);
    expect((await response.json()).session.end_reason).toBe("all_covered");

    const fetched = await (await client.get(`/sessions/${session.id}`)).json();
    expect(fetched.session.status).toBe("ended");
    expect(fetched.session.end_reason).toBe("all_covered");
  });

  test("TC-END-002 assessor ends a session without a reason", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const { session } = await assessmentWithSession(client, f, "END-002");

    const response = await endSession(client, session.id);
    expect(response.status()).toBe(200);
    const fetched = await (await client.get(`/sessions/${session.id}`)).json();
    expect(fetched.session.status).toBe("ended");
    expect(fetched.session.end_reason).toBe("manual_assessor");
  });

  test("TC-END-003 ending an already-ended session returns 422", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const { session } = await assessmentWithSession(client, f, "END-003");
    expect((await endSession(client, session.id, "manual_assessor")).status()).toBe(
      200,
    );

    const second = await endSession(client, session.id, "manual_assessor");
    expect(second.status()).toBe(422);
    expect((await second.json()).errors[0].message).toBe(
      "Session is already ended",
    );
  });

  test("TC-END-004 invalid end reason returns 422", async ({ request }) => {
    const f = fixtures();
    const client = api(request);

    const response = await endSession(
      client,
      f.verdict.liveSessionId,
      "candidate_quit",
    );
    expect(response.status()).toBe(422);
    expect((await response.json()).errors[0].message).toBe("Invalid end reason");

    const fetched = await (
      await client.get(`/sessions/${f.verdict.liveSessionId}`)
    ).json();
    expect(fetched.session.status).toBe("active");
  });

  test("TC-END-005 all documented end reasons are accepted", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    for (const reason of [
      "manual_candidate",
      "manual_assessor",
      "all_covered",
      "time_ceiling",
      "error",
    ]) {
      const { session } = await assessmentWithSession(
        client,
        f,
        `END-005 ${reason}`,
      );
      const response = await endSession(client, session.id, reason);
      expect(response.status(), `${reason} must be accepted`).toBe(200);
      const fetched = await (await client.get(`/sessions/${session.id}`)).json();
      expect(fetched.session.end_reason).toBe(reason);
    }
  });

  test("TC-END-007 audio_complete ends an active session as all_covered", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const { session } = await assessmentWithSession(client, f, "END-007");

    const response = await request.post(
      `${API_URL}/sessions/${session.invite_token}/audio_complete`,
    );
    expect(response.status()).toBe(200);
    expect((await response.json()).ended).toBe(true);

    const fetched = await (await client.get(`/sessions/${session.id}`)).json();
    expect(fetched.session.status).toBe("ended");
    expect(fetched.session.end_reason).toBe("all_covered");
  });

  test("TC-END-008 audio_complete is idempotent", async ({ request }) => {
    const f = fixtures();
    const client = api(request);
    const { session } = await assessmentWithSession(client, f, "END-008");

    const first = await request.post(
      `${API_URL}/sessions/${session.invite_token}/audio_complete`,
    );
    expect(first.status()).toBe(200);
    const firstJson = await first.json();
    expect(firstJson.ended).toBe(true);

    const second = await request.post(
      `${API_URL}/sessions/${session.invite_token}/audio_complete`,
    );
    expect(second.status()).toBe(200);
    expect((await second.json()).ended).toBe(true);

    const portfolio = await client.get(`/sessions/${session.id}/portfolio`);
    expect([200, 202]).toContain(portfolio.status());
  });

  test("TC-END-010 ending creates a portfolio when absent", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const { session } = await assessmentWithSession(client, f, "END-010");

    expect((await endSession(client, session.id, "manual_assessor")).status()).toBe(
      200,
    );

    const portfolio = await client.get(`/sessions/${session.id}/portfolio`);
    expect([200, 202]).toContain(portfolio.status());
    const json = await portfolio.json();
    if (portfolio.status() === 200) {
      expect(json.portfolio.session_id).toBe(session.id);
      expect(["pending", "generating", "complete", "failed"]).toContain(
        json.portfolio.generation_status,
      );
    } else {
      expect(json.status).toBe("generating");
    }
  });

  test("TC-END-011 ending enqueues portfolio generation", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const { session } = await assessmentWithSession(client, f, "END-011");
    expect((await endSession(client, session.id, "manual_assessor")).status()).toBe(
      200,
    );

    // Generation is enqueued by EndHandler; the observable API contract is that
    // the session now reports a portfolio in a queued/generating state.
    const response = await client.get(`/sessions/${session.id}/portfolio`);
    expect([200, 202]).toContain(response.status());
  });

  test("TC-END-015 ending a pending session produces a portfolio with no transcript", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const { session } = await assessmentWithSession(client, f, "END-015", {
      candidate_name: "Pending Candidate",
    });
    expect((await endSession(client, session.id, "manual_assessor")).status()).toBe(
      200,
    );

    const transcript = await (
      await client.get(`/sessions/${session.id}/transcript`)
    ).json();
    expect(transcript.turns).toEqual([]);

    const portfolio = await client.get(`/sessions/${session.id}/portfolio`);
    expect([200, 202]).toContain(portfolio.status());
  });
});

test.describe("END — failed verdict regressions", () => {
  test("TC-END-014 re-ending an errored session upgrades the end reason", async ({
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
});
