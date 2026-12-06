import { expect, type APIResponse } from "@playwright/test";
import { ApiClient } from "./api";

export interface Anchors {
  l1_anchor: string;
  l2_anchor: string;
  l3_anchor: string;
  l4_anchor: string;
  l5_anchor: string;
}

export function anchors(label: string): Anchors {
  return {
    l1_anchor: `${label} L1 anchor`,
    l2_anchor: `${label} L2 anchor`,
    l3_anchor: `${label} L3 anchor`,
    l4_anchor: `${label} L4 anchor`,
    l5_anchor: `${label} L5 anchor`,
  };
}

export function skillPayload(
  label: string,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    skill_id: null,
    skill_label: label,
    is_custom: true,
    scope_include: `${label} scope include`,
    scope_exclude: `${label} scope exclude`,
    ...anchors(label),
    expected_level: 3,
    display_order: 0,
    ...overrides,
  };
}

export function assessmentPayload(
  name: string,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    name,
    time_limit_min: 45,
    language: "en",
    ...overrides,
  };
}

export async function body<T = any>(response: APIResponse): Promise<T> {
  return (await response.json()) as T;
}

export async function createAssessment(
  client: ApiClient,
  name: string,
  overrides: Record<string, unknown> = {},
): Promise<any> {
  const response = await client.post("/assessments", {
    assessment: assessmentPayload(name, overrides),
  });
  expect(
    response.status(),
    `create assessment ${name} failed: ${await response.text()}`,
  ).toBe(201);
  return (await body(response)).assessment;
}

export async function createAssessmentWithSkills(
  client: ApiClient,
  name: string,
  skills: Array<Record<string, unknown>>,
  overrides: Record<string, unknown> = {},
): Promise<any> {
  return createAssessment(client, name, {
    assessment_skills_attributes: skills,
    ...overrides,
  });
}

export async function createVacancy(
  client: ApiClient,
  roleTitle: string,
  skills: Array<Record<string, unknown>> = [],
  overrides: Record<string, unknown> = {},
): Promise<any> {
  const response = await client.post("/vacancies", {
    vacancy: {
      role_title: roleTitle,
      culture_dimensions: "Ownership-driven",
      competency_expectations: "Strong communicator",
      vacancy_skills_attributes: skills,
      ...overrides,
    },
  });
  expect(
    response.status(),
    `create vacancy ${roleTitle} failed: ${await response.text()}`,
  ).toBe(201);
  return (await body(response)).vacancy;
}

export async function createSession(
  client: ApiClient,
  assessmentId: number,
  data: Record<string, unknown> = {},
): Promise<any> {
  const response = await client.post(`/assessments/${assessmentId}/sessions`, {
    session: data,
  });
  expect(
    response.status(),
    `create session failed: ${await response.text()}`,
  ).toBe(201);
  return (await body(response)).session;
}

export async function endSession(
  client: ApiClient,
  sessionId: number,
  reason?: string,
): Promise<APIResponse> {
  return client.post(
    `/sessions/${sessionId}/end_session`,
    reason ? { session: { reason } } : {},
  );
}

export function uniqueName(prefix: string, label: string): string {
  return `${prefix} ${label} ${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
}
