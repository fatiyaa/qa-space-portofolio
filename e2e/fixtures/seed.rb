# Seeds deterministic fixtures for the Playwright suite.
# Invoked by e2e/global-setup.ts through `rails runner`.
# Prints a single E2E_FIXTURES:<json> line consumed by the runner.

require 'json'

prefix = ENV.fetch('E2E_PREFIX')
now = Time.current

org = Organization.find_by!(scheme: 'test-corp')
admin = User.find_by!(email: 'admin@example.com')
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
      created_at: now + (i + 1).seconds,
      updated_at: now + (i + 1).seconds
    )
  end.id
end

pagination_vacancy_ids = 25.times.map do |i|
  vacancy = Vacancy.create!(
    tenant_id: org.id,
    created_by: admin.id,
    role_title: "#{prefix} VAC %02d" % (i + 1),
    created_at: now + (i + 1).seconds,
    updated_at: now + (i + 1).seconds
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

# --- tenant-isolation fixture ------------------------------------------------
globex = Organization.find_or_create_by!(scheme: 'globex') do |organization|
  organization.name = 'Globex'
  organization.identifier = 'globex'
  organization.host = 'globex.example'
end

foreign_assessment = Assessment.create!(
  tenant_id: globex.id,
  created_by: admin.id,
  name: "#{prefix} FOREIGN assessment",
  time_limit_min: 45
)

payload = {
  prefix: prefix,
  tenantId: org.id,
  deleteAssessmentId: delete_assessment.id,
  deleteSessionId: delete_session.id,
  activeSessionId: active_session.id,
  errorSessionId: error_session.id,
  inviteAssessmentId: invite_assessment.id,
  foreignAssessmentId: foreign_assessment.id,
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
  }
}

puts "E2E_FIXTURES:#{JSON.generate(payload)}"
