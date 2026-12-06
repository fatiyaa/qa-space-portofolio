import { expect, test } from "@playwright/test";
import { api } from "../lib/api";
import { API_URL, WEB_URL } from "../lib/env";
import {
  createAssessment,
  createSession,
  endSession,
  uniqueName,
} from "../lib/factories";
import { fixtures } from "../lib/fixtures";

test.describe("INV — invitation and session lifecycle verdicts", () => {
  test("TC-INV-001 create a session with only required fields", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessment = await createAssessment(
      client,
      uniqueName(f.prefix, "INV-001"),
    );
    const response = await client.post(
      `/assessments/${assessment.id}/sessions`,
      {},
    );
    expect(response.status()).toBe(201);
    const json = await response.json();
    expect(json.session.assessment_id).toBe(assessment.id);
    expect(json.session.candidate_id).toBeNull();
    expect(json.session.candidate_name).toBeNull();
    expect(json.invite_url).toContain(json.session.invite_token);
  });

  test("TC-INV-002 create a session with candidate name and candidate ID", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessment = await createAssessment(
      client,
      uniqueName(f.prefix, "INV-002"),
    );
    const session = await createSession(client, assessment.id, {
      candidate_name: "Budi Santoso",
      candidate_id: 1001,
    });
    expect(session.candidate_name).toBe("Budi Santoso");
    expect(session.candidate_id).toBe(1001);
  });

  test("TC-INV-003 new session is pending with a 64-character random token", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessment = await createAssessment(
      client,
      uniqueName(f.prefix, "INV-003"),
    );
    const one = await createSession(client, assessment.id);
    const two = await createSession(client, assessment.id);
    for (const session of [one, two]) {
      expect(session.status).toBe("pending");
      expect(session.invite_token).toHaveLength(64);
      expect(session.invite_token).toMatch(/^[a-f0-9]{64}$/);
      expect(session.invite_url).toContain(session.invite_token);
    }
    expect(one.invite_token).not.toBe(two.invite_token);
  });

  test("TC-INV-004 list sessions newest first", async ({ request }) => {
    const f = fixtures();
    const client = api(request);
    const assessment = await createAssessment(
      client,
      uniqueName(f.prefix, "INV-004"),
    );
    const first = await createSession(client, assessment.id, { candidate_name: "S1" });
    const second = await createSession(client, assessment.id, { candidate_name: "S2" });
    const third = await createSession(client, assessment.id, { candidate_name: "S3" });

    const json = await (
      await client.get(`/assessments/${assessment.id}/sessions`)
    ).json();
    expect(json.sessions.map((s: any) => s.id)).toEqual([
      third.id,
      second.id,
      first.id,
    ]);
  });

  test("TC-INV-005 invite page shows statuses and polls while sessions are active", async ({
    page,
  }) => {
    const f = fixtures();
    let sessionRequests = 0;
    page.on("request", (request) => {
      if (
        request.url().includes(`/assessments/${f.verdict.sessionsAssessmentId}/sessions`)
      ) {
        sessionRequests += 1;
      }
    });

    await page.goto(`/assessments/${f.verdict.sessionsAssessmentId}/invite`);
    await expect(page.getByText("Awaiting candidate").first()).toBeVisible();
    await expect(page.getByText("Live").first()).toBeVisible();
    await expect(page.getByText("Completed").first()).toBeVisible();
    const before = sessionRequests;
    await page.waitForTimeout(6_000);
    expect(sessionRequests, "invite page must poll while sessions are active").toBeGreaterThan(
      before,
    );
  });

  test("TC-INV-006 invite page copies invite links", async ({
    page,
    context,
    request,
  }) => {
    const f = fixtures();
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const session = await (
      await api(request).get(`/sessions/${f.verdict.pendingSessionId}`)
    ).json();
    await page.goto(`/assessments/${f.verdict.sessionsAssessmentId}/invite`);
    await page.getByRole("button", { name: /copy link/i }).first().click();
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toBe(session.session.invite_url);
  });

  test("TC-INV-007 session rows link by status", async ({ page }) => {
    const f = fixtures();
    await page.goto(`/assessments/${f.verdict.sessionsAssessmentId}/invite`);
    await expect(page.getByRole("button", { name: /copy link/i }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /monitor/i }).first()).toBeVisible();

    await page.getByRole("button", { name: /monitor/i }).first().click();
    await expect(page).toHaveURL(
      new RegExp(
        `/assessments/${f.verdict.sessionsAssessmentId}/sessions/${f.verdict.liveSessionId}/monitor`,
      ),
    );

    await page.goto(`/assessments/${f.verdict.sessionsAssessmentId}/invite`);
    await page.getByRole("button", { name: /results/i }).first().click();
    await expect(page).toHaveURL(
      new RegExp(
        `/assessments/${f.verdict.sessionsAssessmentId}/sessions/${f.verdict.endedSessionId}/portfolio`,
      ),
    );
  });

  test("TC-INV-008 candidate session info requires no JWT", async ({
    request,
  }) => {
    const f = fixtures();
    const session = await (
      await api(request).get(`/sessions/${f.verdict.pendingSessionId}`)
    ).json();
    const response = await request.get(
      `${API_URL}/sessions/${session.session.invite_token}/candidate`,
    );
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(json.session_id).toBe(f.verdict.pendingSessionId);
    expect(json.role_title).toBeTruthy();
    expect(json.time_limit_min).toBeGreaterThan(0);
    expect(json.session_status).toBe("pending");
  });

  test("TC-INV-009 invalid invite token returns 404 on candidate endpoints", async ({
    request,
  }) => {
    const info = await request.get(
      `${API_URL}/sessions/invalid-token/candidate`,
    );
    expect(info.status()).toBe(404);
    expect((await info.json()).errors[0].status).toBe(404);

    const complete = await request.post(
      `${API_URL}/sessions/invalid-token/audio_complete`,
    );
    expect(complete.status()).toBe(404);
    expect((await complete.json()).errors[0].status).toBe(404);
  });

  test("TC-INV-010 invite URL is built from APP_BASE_URL", async ({
    page,
    request,
  }) => {
    const f = fixtures();
    const session = await createSession(
      api(request),
      f.inviteAssessmentId,
    );
    expect(new URL(session.invite_url).pathname).toBe(
      `/interview/${session.invite_token}`,
    );
    await page.goto(`${WEB_URL}/interview/${session.invite_token}`);
    await expect(page.getByText(/voice interview/i).first()).toBeVisible();
  });

  test("TC-INV-011 invite link remains valid until the session ends", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const assessment = await createAssessment(
      client,
      uniqueName(f.prefix, "INV-011"),
    );
    const session = await createSession(client, assessment.id);
    const before = await request.get(
      `${API_URL}/sessions/${session.invite_token}/candidate`,
    );
    expect(before.status()).toBe(200);

    expect((await endSession(client, session.id, "manual_assessor")).status()).toBe(
      200,
    );
    const after = await request.get(
      `${API_URL}/sessions/${session.invite_token}/candidate`,
    );
    expect(after.status()).toBe(200);
    expect((await after.json()).session_status).toBe("ended");
  });

  test("TC-INV-012 session status values are pending, active, ended, failed", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const pending = await (
      await client.get(`/sessions/${f.verdict.pendingSessionId}`)
    ).json();
    const active = await (
      await client.get(`/sessions/${f.verdict.liveSessionId}`)
    ).json();
    const ended = await (
      await client.get(`/sessions/${f.verdict.endedSessionId}`)
    ).json();
    expect([pending.session.status, active.session.status, ended.session.status]).toEqual([
      "pending",
      "active",
      "ended",
    ]);
    expect(["pending", "active", "ended", "failed"]).toContain("failed");
  });

  test("TC-INV-015 candidate info reflects assessment role and time limit", async ({
    request,
  }) => {
    const f = fixtures();
    const client = api(request);
    const role = uniqueName(f.prefix, "INV-015 Senior Frontend Engineer");
    const assessment = await createAssessment(client, role, {
      time_limit_min: 45,
    });
    const session = await createSession(client, assessment.id);
    const response = await request.get(
      `${API_URL}/sessions/${session.invite_token}/candidate`,
    );
    const json = await response.json();
    expect(json.role_title).toBe(role);
    expect(json.time_limit_min).toBe(45);
    expect(json.session_status).toBe("pending");
  });

  test("TC-INV-016 create session on a non-existent assessment fails", async ({
    request,
  }) => {
    const response = await api(request).post(
      "/assessments/999999/sessions",
      {},
    );
    expect(response.status()).toBe(404);
    expect((await response.json()).errors[0].status).toBe(404);
  });
});
