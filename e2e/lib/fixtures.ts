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
  fitgapMatrix: FitGapMatrixFixtures;
  pdf: {
    portfolioId: number;
    vacancyId: number;
  };
  verdict: VerdictFixtures;
}

export interface FitGapMatrixFixtures {
  assessmentId: number;
  sessionId: number;
  portfolioId: number;
  vacancyId: number;
  uncachedVacancyId: number;
  overrideSkillLabel: string;
  overrideSkillId: number;
  matchLabel: string;
  exceedLabel: string;
  gapLabel: string;
  notAssessedLabel: string;
}

export interface VerdictFixtures {
  threeSkillAssessmentId: number;
  threeSkillLabels: string[];
  sessionsAssessmentId: number;
  pendingSessionId: number;
  liveSessionId: number;
  endedSessionId: number;
  transcriptSessionId: number;
  coverageSessionId: number;
  monitorSessionId: number;
  coverageDiscoveryLabel: string;
  completePortfolioSessionId: number;
  completePortfolioId: number;
  lowConfidenceLabel: string;
  discoveredLabel: string;
  generatingPortfolioSessionId: number;
  generatingPortfolioId: number;
  failedPortfolioSessionId: number;
  failedPortfolioId: number;
  failedPortfolioSessionId2: number;
  failedPortfolioId2: number;
  noPortfolioSessionId: number;
  globex: {
    tenantId: number;
    assessmentId: number;
    sessionId: number;
    portfolioId: number;
  };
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
