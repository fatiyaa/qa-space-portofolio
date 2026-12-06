# frozen_string_literal: true

# Restore taxonomy identity for skills created through the UI before the
# SkillPicker started preserving skill_id. Only rows whose label matches
# exactly one taxonomy skill are updated, so ambiguous labels stay untouched.
class BackfillTaxonomySkillIds < ActiveRecord::Migration[7.0]
  def up
    execute <<~SQL
      UPDATE assessment_skills AS s
      SET skill_id = t.skill_id
      FROM skill_taxonomies AS t
      WHERE s.skill_id IS NULL
        AND s.is_custom = false
        AND lower(trim(s.skill_label)) = lower(trim(t.skill_label))
        AND (
          SELECT count(*)
          FROM skill_taxonomies AS t2
          WHERE lower(trim(t2.skill_label)) = lower(trim(s.skill_label))
        ) = 1
    SQL

    execute <<~SQL
      UPDATE vacancy_skills AS s
      SET skill_id = t.skill_id
      FROM skill_taxonomies AS t
      WHERE s.skill_id IS NULL
        AND lower(trim(s.skill_label)) = lower(trim(t.skill_label))
        AND (
          SELECT count(*)
          FROM skill_taxonomies AS t2
          WHERE lower(trim(t2.skill_label)) = lower(trim(s.skill_label))
        ) = 1
    SQL
  end

  def down
    # Data backfill is not reversible; the previous values were NULL.
  end
end
