import { scoreBand } from "@/domain/scoring/band";

export function ScoreSummary({ total, maxTotal }: { total: number; maxTotal: number }) {
  const band = scoreBand(total);

  return (
    <section aria-labelledby="score-heading" className="rounded-base border border-border bg-surface p-5">
      <h2 id="score-heading" className="sr-only">
        Score
      </h2>
      <p className="text-display font-semibold tracking-tight">
        {total} / {maxTotal}
      </p>
      <p className="text-heading font-medium">{band}</p>
      <p className="mt-2 max-w-xl text-caption text-muted-foreground">
        Every point comes from a named rubric check. Checks are pass or fail, never partial, so you
        can trace the score to the decision that earned or lost it.
      </p>
    </section>
  );
}
