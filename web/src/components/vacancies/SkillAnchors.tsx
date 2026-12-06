import { useState } from "react";
import type { VacancySkill } from "@/types";

interface SkillAnchorsProps {
  skill?: Partial<VacancySkill>;
  level: number;
}

export default function SkillAnchors({ skill, level }: SkillAnchorsProps) {
  const [open, setOpen] = useState(false);
  const selectedAnchor = skill?.[`l${level}_anchor` as keyof VacancySkill] as string | undefined;

  return (
    <div className="space-y-1">
      {!open && selectedAnchor && (
        <p className="text-xs text-muted-foreground bg-muted/50 rounded p-2">{selectedAnchor}</p>
      )}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="text-xs text-primary hover:underline"
      >
        {open ? "Hide all L1–L5 anchors" : "Show all L1–L5 anchors"}
      </button>
      {open && (
        <div className="space-y-1 bg-muted/50 rounded p-2 text-xs text-muted-foreground">
          {[1, 2, 3, 4, 5].map((anchorLevel) => {
            const anchor = skill?.[`l${anchorLevel}_anchor` as keyof VacancySkill] as string | undefined;
            return anchor ? (
              <div key={anchorLevel}>
                <span className="font-medium text-foreground">L{anchorLevel}</span> {anchor}
              </div>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
}
