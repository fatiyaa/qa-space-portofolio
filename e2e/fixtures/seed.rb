# Seeds deterministic fixtures for the Playwright suite.
# Invoked by e2e/global-setup.ts through `rails runner`.
# Prints a single E2E_FIXTURES:<json> line consumed by the runner.

require 'json'

prefix = ENV.fetch('E2E_PREFIX')
now = Time.current

org = Organization.find_by!(scheme: 'test-corp')
admin = User.find_or_initialize_by(email: 'admin@example.com')
admin.update!(
  password: 'admin123',
  password_confirmation: 'admin123',
  role: 'admin'
)
tax = SkillTaxonomy.find_by!(skill_id: 'SK-ENG-001')
other_tax = SkillTaxonomy.where.not(skill_id: tax.skill_id).order(:skill_id).first!

make_assessment = lambda do |name|
  Assessment.create!(
    tenant_id: org.id,
    created_by: admin.id,
    name: name,
    time_limit_min: 45,
    language: 'en'
  )
end

# --- delete guard: an assessment that owns a session -------------------------
delete_assessment = make_assessment.call("#{prefix} Delete target")
delete_session = Session.create!(
  tenant_id: org.id,
  assessment_id: delete_assessment.id,
  candidate_name: 'Delete Fixture Candidate'
)

# --- end-session fixtures ----------------------------------------------------
active_assessment = make_assessment.call("#{prefix} Active session target")
active_session = Session.create!(
  tenant_id: org.id,
  assessment_id: active_assessment.id,
  status: 'active',
  started_at: now - 120.seconds,
  candidate_name: 'Active Fixture Candidate'
)

error_assessment = make_assessment.call("#{prefix} Error session target")
error_session = Session.create!(
  tenant_id: org.id,
  assessment_id: error_assessment.id,
  status: 'ended',
  end_reason: 'error',
  started_at: now - 300.seconds,
  ended_at: now,
  duration_seconds: 300,
  candidate_name: 'Error Fixture Candidate'
)

# --- invite fixtures ---------------------------------------------------------
invite_assessment = make_assessment.call("#{prefix} Invite target")

# --- pagination fixtures (25 each, newest first) ------------------------------
# Future timestamps guarantee these rows occupy the first pages even though the
# development database already carries older records.
pagination_assessment_ids = 25.times.map do |i|
  make_assessment.call("#{prefix} ASMT %02d" % (i + 1)).tap do |assessment|
    assessment.update_columns(
      created_at: now + 10.years + (i + 1).seconds,
      updated_at: now + 10.years + (i + 1).seconds
    )
  end.id
end

pagination_vacancy_ids = 25.times.map do |i|
  vacancy = Vacancy.create!(
    tenant_id: org.id,
    created_by: admin.id,
    role_title: "#{prefix} VAC %02d" % (i + 1),
    created_at: now + 10.years + (i + 1).seconds,
    updated_at: now + 10.years + (i + 1).seconds
  )
  vacancy.id
end

# --- fit/gap fixtures --------------------------------------------------------
fitgap_assessment = make_assessment.call("#{prefix} FitGap target")
fitgap_session = Session.create!(
  tenant_id: org.id,
  assessment_id: fitgap_assessment.id,
  status: 'ended',
  end_reason: 'manual_assessor',
  started_at: now - 1.hour,
  ended_at: now,
  duration_seconds: 3600,
  candidate_name: 'FitGap Fixture Candidate'
)

portfolio = Portfolio.create!(
  session_id: fitgap_session.id,
  candidate_id: 9001,
  generation_status: 'complete',
  generated_at: now
)

overridden_skill = PortfolioSkill.create!(
  portfolio_id: portfolio.id,
  skill_id: tax.skill_id,
  skill_label: tax.skill_label,
  ai_level: 2,
  ai_confidence: 'medium',
  evidence: [],
  competency_summary: 'Fixture portfolio evidence for the taxonomy skill.'
)

AssessorOverride.create!(
  portfolio_skill_id: overridden_skill.id,
  ai_level: 2,
  override_level: 2,
  assessor_notes: 'Assessor confirmed the level in the fixture.',
  overridden_by: admin.id,
  overridden_at: now
)

PortfolioSkill.create!(
  portfolio_id: portfolio.id,
  skill_id: other_tax.skill_id,
  skill_label: other_tax.skill_label,
  ai_level: 4,
  ai_confidence: 'high',
  evidence: [],
  competency_summary: 'Fixture portfolio evidence for the comparison skill.'
)

fitgap_vacancy = Vacancy.create!(
  tenant_id: org.id,
  created_by: admin.id,
  role_title: "#{prefix} FitGap Vacancy"
)

expected_levels = {
  tax.skill_label => 4,
  other_tax.skill_label => 3
}

expected_levels.each do |label, level|
  skill_id = label == tax.skill_label ? tax.skill_id : other_tax.skill_id
  VacancySkill.create!(
    vacancy_id: fitgap_vacancy.id,
    skill_id: skill_id,
    skill_label: label,
    expected_level: level
  )
end

# Build the report through the real engine so the fixture mirrors what the API
# actually returns (including fields the engine currently omits).
class E2EStubGemini
  def generate_content(_prompt, temperature: 0.4)
    {
      'culture_narrative' => 'Fixture culture narrative.',
      'overall_narrative' => 'Fixture overall narrative.'
    }
  end
end

FitGap::Engine.new(
  portfolio: portfolio,
  vacancy: fitgap_vacancy,
  gemini_client: E2EStubGemini.new
).call

empty_vacancy = Vacancy.create!(
  tenant_id: org.id,
  created_by: admin.id,
  role_title: "#{prefix} Empty Vacancy"
)

# --- fit/gap result matrix ----------------------------------------------------
matrix_assessment = make_assessment.call("#{prefix} FitGap matrix target")
matrix_session = Session.create!(
  tenant_id: org.id,
  assessment_id: matrix_assessment.id,
  status: 'ended',
  end_reason: 'manual_assessor',
  started_at: now - 2.hours,
  ended_at: now - 1.hour,
  duration_seconds: 3600,
  candidate_name: 'FitGap Matrix Candidate'
)
matrix_portfolio = Portfolio.create!(
  session_id: matrix_session.id,
  candidate_id: 9300,
  generation_status: 'complete',
  generated_at: now
)
matrix_labels = {
  match: "#{prefix} Matrix Match",
  exceed: "#{prefix} Matrix Exceed",
  gap: "#{prefix} Matrix Gap",
  override: "#{prefix} Matrix Override",
  not_assessed: "#{prefix} Matrix Missing"
}
matrix_levels = {
  match: 3,
  exceed: 5,
  gap: 2,
  override: 2
}
matrix_levels.each do |key, level|
  PortfolioSkill.create!(
    portfolio_id: matrix_portfolio.id,
    skill_id: nil,
    skill_label: matrix_labels[key],
    is_discovered: false,
    ai_level: level,
    ai_confidence: key == :gap ? 'low' : 'high',
    evidence: ["#{prefix} matrix evidence #{key}"],
    competency_summary: "#{prefix} matrix summary #{key}"
  )
end
matrix_override_skill = PortfolioSkill.find_by!(
  portfolio_id: matrix_portfolio.id,
  skill_label: matrix_labels[:override]
)
AssessorOverride.create!(
  portfolio_skill_id: matrix_override_skill.id,
  ai_level: 2,
  override_level: 4,
  assessor_notes: 'Matrix override',
  overridden_by: admin.id,
  overridden_at: now
)

matrix_vacancy = Vacancy.create!(
  tenant_id: org.id,
  created_by: admin.id,
  role_title: "#{prefix} FitGap Matrix Vacancy"
)
{
  match: 3,
  exceed: 3,
  gap: 4,
  override: 4,
  not_assessed: 3
}.each do |key, level|
  VacancySkill.create!(
    vacancy_id: matrix_vacancy.id,
    skill_id: nil,
    skill_label: matrix_labels[key],
    expected_level: level
  )
end

FitGap::Engine.new(
  portfolio: matrix_portfolio,
  vacancy: matrix_vacancy,
  gemini_client: E2EStubGemini.new
).call

matrix_uncached_vacancy = Vacancy.create!(
  tenant_id: org.id,
  created_by: admin.id,
  role_title: "#{prefix} FitGap Uncached Vacancy"
)
VacancySkill.create!(
  vacancy_id: matrix_uncached_vacancy.id,
  skill_id: nil,
  skill_label: matrix_labels[:match],
  expected_level: 3
)

# --- clean PDF export fixture (no override, so Prawn's built-in fonts work) ----
pdf_assessment = make_assessment.call("#{prefix} PDF target")
pdf_session = Session.create!(
  tenant_id: org.id,
  assessment_id: pdf_assessment.id,
  status: 'ended',
  end_reason: 'manual_assessor',
  started_at: now - 50.minutes,
  ended_at: now - 20.minutes,
  duration_seconds: 1800,
  candidate_name: 'PDF Candidate'
)
pdf_portfolio = Portfolio.create!(
  session_id: pdf_session.id,
  candidate_id: 9400,
  generation_status: 'complete',
  generated_at: now
)
PortfolioSkill.create!(
  portfolio_id: pdf_portfolio.id,
  skill_id: tax.skill_id,
  skill_label: tax.skill_label,
  is_discovered: false,
  ai_level: 3,
  ai_confidence: 'high',
  evidence: ['Concrete PDF fixture evidence.'],
  competency_summary: 'Solid PDF fixture competency summary.'
)
PortfolioSkill.create!(
  portfolio_id: pdf_portfolio.id,
  skill_id: nil,
  skill_label: 'PDF Discovered Skill',
  is_discovered: true,
  ai_level: 2,
  ai_confidence: 'medium',
  evidence: ['Discovered PDF fixture evidence.'],
  competency_summary: 'Discovered PDF fixture summary.'
)
pdf_vacancy = Vacancy.create!(
  tenant_id: org.id,
  created_by: admin.id,
  role_title: "#{prefix} PDF Vacancy"
)
VacancySkill.create!(
  vacancy_id: pdf_vacancy.id,
  skill_id: tax.skill_id,
  skill_label: tax.skill_label,
  expected_level: 3
)
FitGap::Engine.new(
  portfolio: pdf_portfolio,
  vacancy: pdf_vacancy,
  gemini_client: E2EStubGemini.new
).call

# --- verdict-suite fixtures ---------------------------------------------------
# Extra deterministic records for the tests that back the documented verdicts.

make_skill = lambda do |assessment, label, order, level = 3, suffix = label|
  AssessmentSkill.create!(
    assessment_id: assessment.id,
    skill_id:      nil,
    skill_label:   label,
    is_custom:     true,
    scope_include: "#{prefix} include #{suffix}",
    scope_exclude: "#{prefix} exclude #{suffix}",
    l1_anchor:     "#{prefix} L1 #{suffix}",
    l2_anchor:     "#{prefix} L2 #{suffix}",
    l3_anchor:     "#{prefix} L3 #{suffix}",
    l4_anchor:     "#{prefix} L4 #{suffix}",
    l5_anchor:     "#{prefix} L5 #{suffix}",
    expected_level: level,
    display_order:  order
  )
end

three_skill_labels = %w[Alpha Beta Gamma].map { |name| "#{prefix} Skill #{name}" }
three_skill_assessment = make_assessment.call("#{prefix} Three skill target")
[[three_skill_labels[0], 2], [three_skill_labels[1], 0], [three_skill_labels[2], 1]].each do |label, order|
  make_skill.call(three_skill_assessment, label, order)
end

# Mixed-status sessions for invite/list UI cases.
sessions_assessment = make_assessment.call("#{prefix} Mixed sessions target")
pending_session = Session.create!(
  tenant_id: org.id,
  assessment_id: sessions_assessment.id,
  status: 'pending',
  candidate_name: "#{prefix} Pending Candidate"
)
live_session = Session.create!(
  tenant_id: org.id,
  assessment_id: sessions_assessment.id,
  status: 'active',
  started_at: now - 90.seconds,
  candidate_name: "#{prefix} Live Candidate"
)
ended_session = Session.create!(
  tenant_id: org.id,
  assessment_id: sessions_assessment.id,
  status: 'ended',
  end_reason: 'manual_assessor',
  started_at: now - 30.minutes,
  ended_at: now - 10.minutes,
  duration_seconds: 1200,
  candidate_name: "#{prefix} Ended Candidate"
)

# Active session with twelve transcript turns + mixed coverage rows (monitor).
transcript_assessment = make_assessment.call("#{prefix} Transcript target")
transcript_session = Session.create!(
  tenant_id: org.id,
  assessment_id: transcript_assessment.id,
  status: 'active',
  started_at: now - 5.minutes,
  candidate_name: "#{prefix} Transcript Candidate"
)
12.times do |i|
  TranscriptTurn.create!(
    session_id: transcript_session.id,
    turn_number: i + 1,
    speaker: i.even? ? 'ai' : 'candidate',
    text: "#{prefix} transcript turn #{i + 1}",
    audio_start_ms: i * 1000,
    audio_end_ms: i * 1000 + 800
  )
end
coverage_states = %w[not_yet initiated partial covered]
coverage_states.each_with_index do |state, i|
  CoverageMap.create!(
    session_id: transcript_session.id,
    skill_id: nil,
    skill_label: "#{prefix} Coverage #{i + 1}",
    is_discovered: false,
    state: state,
    probe_count: i,
    last_signal: i.zero? ? nil : "#{prefix} signal #{i}"
  )
end
discovered_label = "#{prefix} Discovered skill"
CoverageMap.create!(
  session_id: transcript_session.id,
  skill_id: nil,
  skill_label: discovered_label,
  is_discovered: true,
  state: 'partial',
  probe_count: 1,
  last_signal: "#{prefix} discovered signal"
)

# Coverage-init fixture: exactly three configured rows, untouched.
coverage_session = Session.create!(
  tenant_id: org.id,
  assessment_id: three_skill_assessment.id,
  status: 'active',
  started_at: now - 2.minutes,
  candidate_name: "#{prefix} Coverage Candidate"
)
three_skill_labels.each do |label|
  CoverageMap.create!(
    session_id: coverage_session.id,
    skill_id: nil,
    skill_label: label,
    is_discovered: false,
    state: 'not_yet',
    probe_count: 0
  )
end

# Portfolio state fixtures.
complete_session = Session.create!(
  tenant_id: org.id,
  assessment_id: transcript_assessment.id,
  status: 'ended',
  end_reason: 'manual_assessor',
  started_at: now - 45.minutes,
  ended_at: now - 20.minutes,
  duration_seconds: 1500,
  candidate_name: "#{prefix} Complete Portfolio Candidate"
)
complete_portfolio = Portfolio.create!(
  session_id: complete_session.id,
  candidate_id: 9100,
  generation_status: 'complete',
  generated_at: now
)
low_confidence_label = "#{prefix} Low confidence skill"
PortfolioSkill.create!(
  portfolio_id: complete_portfolio.id,
  skill_id: nil,
  skill_label: low_confidence_label,
  is_discovered: false,
  ai_level: 2,
  ai_confidence: 'low',
  evidence: ["#{prefix} low confidence evidence"],
  competency_summary: "#{prefix} low confidence summary"
)
PortfolioSkill.create!(
  portfolio_id: complete_portfolio.id,
  skill_id: nil,
  skill_label: discovered_label,
  is_discovered: true,
  ai_level: 4,
  ai_confidence: 'high',
  evidence: ["#{prefix} discovered evidence"],
  competency_summary: "#{prefix} discovered summary"
)

generating_session = Session.create!(
  tenant_id: org.id,
  assessment_id: transcript_assessment.id,
  status: 'ended',
  end_reason: 'manual_assessor',
  started_at: now - 40.minutes,
  ended_at: now - 15.minutes,
  duration_seconds: 1500,
  candidate_name: "#{prefix} Generating Portfolio Candidate"
)
generating_portfolio = Portfolio.create!(
  session_id: generating_session.id,
  candidate_id: 9101,
  generation_status: 'generating'
)

failed_session = Session.create!(
  tenant_id: org.id,
  assessment_id: transcript_assessment.id,
  status: 'ended',
  end_reason: 'manual_assessor',
  started_at: now - 35.minutes,
  ended_at: now - 12.minutes,
  duration_seconds: 1380,
  candidate_name: "#{prefix} Failed Portfolio Candidate"
)
failed_portfolio = Portfolio.create!(
  session_id: failed_session.id,
  candidate_id: 9102,
  generation_status: 'failed',
  generation_error: "#{prefix} stubbed generation failure"
)

failed_session_2 = Session.create!(
  tenant_id: org.id,
  assessment_id: transcript_assessment.id,
  status: 'ended',
  end_reason: 'manual_assessor',
  started_at: now - 35.minutes,
  ended_at: now - 12.minutes,
  duration_seconds: 1380,
  candidate_name: "#{prefix} Failed Portfolio Candidate 2"
)
failed_portfolio_2 = Portfolio.create!(
  session_id: failed_session_2.id,
  candidate_id: 9103,
  generation_status: 'failed',
  generation_error: "#{prefix} stubbed generation failure 2"
)
PortfolioSkill.create!(
  portfolio_id:       failed_portfolio_2.id,
  skill_id:           nil,
  skill_label:        "#{prefix} Failed skill 2",
  is_discovered:      false,
  ai_level:           2,
  ai_confidence:      'low',
  evidence:           ["#{prefix} failed evidence 2"],
  competency_summary: "#{prefix} failed summary 2"
)

no_portfolio_session = Session.create!(
  tenant_id: org.id,
  assessment_id: transcript_assessment.id,
  status: 'ended',
  end_reason: 'manual_assessor',
  started_at: now - 20.minutes,
  ended_at: now - 5.minutes,
  duration_seconds: 900,
  candidate_name: "#{prefix} No Portfolio Candidate"
)

# Secondary tenant used by tenant-scoping and export-isolation cases.
globex_org = Organization.find_by(scheme: 'globex')
unless globex_org
  globex_org = Organization.create!(
    name:       'Globex',
    scheme:     'globex',
    identifier: 'globex',
    host:       'globex.example'
  )
end
globex_assessment = Assessment.create!(
  tenant_id:  globex_org.id,
  created_by: admin.id,
  name:       "#{prefix} Globex assessment",
  time_limit_min: 45,
  language:   'en'
)
globex_session = Session.create!(
  tenant_id:     globex_org.id,
  assessment_id: globex_assessment.id,
  status:        'ended',
  end_reason:    'manual_assessor',
  started_at:    now - 10.minutes,
  ended_at:      now - 2.minutes,
  duration_seconds: 480,
  candidate_name: "#{prefix} Globex Candidate"
)
globex_portfolio = Portfolio.create!(
  session_id:        globex_session.id,
  candidate_id:      9200,
  generation_status: 'complete',
  generated_at:      now
)
PortfolioSkill.create!(
  portfolio_id:       globex_portfolio.id,
  skill_id:           nil,
  skill_label:        "#{prefix} Globex skill",
  is_discovered:      false,
  ai_level:           3,
  ai_confidence:      'high',
  evidence:           ["#{prefix} globex evidence"],
  competency_summary: "#{prefix} globex summary"
)

candidate_user = User.find_or_initialize_by(email: 'candidate@example.com')
candidate_user.update!(
  password: 'Password123!',
  password_confirmation: 'Password123!',
  role: 'user'
)

payload = {
  prefix: prefix,
  tenantId: org.id,
  deleteAssessmentId: delete_assessment.id,
  deleteSessionId: delete_session.id,
  activeSessionId: active_session.id,
  errorSessionId: error_session.id,
  inviteAssessmentId: invite_assessment.id,
  emptyVacancyId: empty_vacancy.id,
  paginationAssessmentIds: pagination_assessment_ids,
  paginationVacancyIds: pagination_vacancy_ids,
  fitgap: {
    assessmentId: fitgap_assessment.id,
    sessionId: fitgap_session.id,
    portfolioId: portfolio.id,
    vacancyId: fitgap_vacancy.id,
    overriddenSkillLabel: tax.skill_label,
    requiredLevels: expected_levels
  },
  taxonomy: {
    skillId: tax.skill_id,
    label: tax.skill_label,
    scopeExclude: tax.scope_exclude,
    l1: tax.l1_anchor,
    l2: tax.l2_anchor,
    l3: tax.l3_anchor,
    l4: tax.l4_anchor,
    l5: tax.l5_anchor
  },
  fitgapMatrix: {
    assessmentId: matrix_assessment.id,
    sessionId: matrix_session.id,
    portfolioId: matrix_portfolio.id,
    vacancyId: matrix_vacancy.id,
    uncachedVacancyId: matrix_uncached_vacancy.id,
    overrideSkillLabel: matrix_labels[:override],
    overrideSkillId: matrix_override_skill.id,
    matchLabel: matrix_labels[:match],
    exceedLabel: matrix_labels[:exceed],
    gapLabel: matrix_labels[:gap],
    notAssessedLabel: matrix_labels[:not_assessed]
  },
  pdf: {
    portfolioId: pdf_portfolio.id,
    vacancyId: pdf_vacancy.id
  },
  verdict: {
    threeSkillAssessmentId: three_skill_assessment.id,
    threeSkillLabels: three_skill_labels,
    sessionsAssessmentId: sessions_assessment.id,
    pendingSessionId: pending_session.id,
    liveSessionId: live_session.id,
    endedSessionId: ended_session.id,
    transcriptSessionId: transcript_session.id,
    coverageSessionId: coverage_session.id,
    monitorSessionId: transcript_session.id,
    coverageDiscoveryLabel: discovered_label,
    completePortfolioSessionId: complete_session.id,
    completePortfolioId: complete_portfolio.id,
    lowConfidenceLabel: low_confidence_label,
    discoveredLabel: discovered_label,
    generatingPortfolioSessionId: generating_session.id,
    generatingPortfolioId: generating_portfolio.id,
    failedPortfolioSessionId: failed_session.id,
    failedPortfolioId: failed_portfolio.id,
    failedPortfolioSessionId2: failed_session_2.id,
    failedPortfolioId2: failed_portfolio_2.id,
    noPortfolioSessionId: no_portfolio_session.id,
    globex: {
      tenantId: globex_org.id,
      assessmentId: globex_assessment.id,
      sessionId: globex_session.id,
      portfolioId: globex_portfolio.id
    }
  }
}

puts "E2E_FIXTURES:#{JSON.generate(payload)}"
