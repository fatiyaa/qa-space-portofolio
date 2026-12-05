import fs from "node:fs";
import { FIXTURES_FILE } from "./env";

export interface TaxonomyFixture {
  skillId: string;
  label: string;
  scopeExclude: string;
  l1: string;
  l2: string;
  l3: string;
  l4: string;
  l5: string;
}

export interface Fixtures {
  prefix: string;
  token: string;
  webUrl: string;
  apiUrl: string;
  tenantId: number;
  deleteAssessmentId: number;
  deleteSessionId: number;
  activeSessionId: number;
  errorSessionId: number;
  inviteAssessmentId: number;
  foreignAssessmentId: number;
  emptyVacancyId: number;
  paginationAssessmentIds: number[];
  paginationVacancyIds: number[];
  fitgap: {
    assessmentId: number;
    sessionId: number;
    portfolioId: number;
    vacancyId: number;
    overriddenSkillLabel: string;
    requiredLevels: Record<string, number>;
  };
  taxonomy: TaxonomyFixture;
}

let cached: Fixtures | null = null;

export function fixtures(): Fixtures {
  if (cached) return cached;
  if (!fs.existsSync(FIXTURES_FILE)) {
    throw new Error(
      `Missing ${FIXTURES_FILE}. Run the suite through Playwright (global setup seeds fixtures).`,
    );
  }
  cached = JSON.parse(fs.readFileSync(FIXTURES_FILE, "utf8")) as Fixtures;
  return cached;
}
