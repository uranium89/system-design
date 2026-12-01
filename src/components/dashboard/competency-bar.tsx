import type { CompetencyMastery } from "@/domain/mastery/types";

export function CompetencyBar({ row }: { row: CompetencyMastery }) {
  return (
    <li className="flex flex-col gap-1 border-b border-border py-2 last:border-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{row.competencyId}</span>
        <span className="text-caption">
          {row.mastery} · {row.band}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${row.competencyId} mastery`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={row.mastery}
        className="h-2 overflow-hidden rounded-small bg-muted"
      >
        <div className="h-full rounded-small bg-primary" style={{ width: `${row.mastery}%` }} />
      </div>
      <p className="text-caption text-muted-foreground">
        {row.attempted} / {row.available} challenges attempted
      </p>
    </li>
  );
}
