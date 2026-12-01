import type { Challenge } from "@/domain/content/types";

export function RubricPreview({ rubric }: { rubric: Challenge["rubric"] }) {
  const total = rubric.checks.reduce((sum, check) => sum + check.points, 0);

  return (
    <section aria-labelledby="rubric-heading" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="rubric-heading" className="text-heading font-semibold">
          Rubric
        </h2>
        <p className="text-caption text-muted-foreground">
          version {rubric.version} · {total} points
        </p>
      </div>
      <ol className="flex flex-col gap-2">
        {rubric.checks.map((check) => (
          <li
            key={check.id}
            className="flex items-start justify-between gap-4 rounded-base border border-border bg-surface px-4 py-3"
          >
            <div>
              <p className="font-medium">{check.description}</p>
              <p className="text-caption text-muted-foreground">{check.kind}</p>
            </div>
            <span className="shrink-0 font-mono text-caption">{check.points} pts</span>
          </li>
        ))}
      </ol>
      <p className="text-right font-semibold">Total: {total} points</p>
    </section>
  );
}
