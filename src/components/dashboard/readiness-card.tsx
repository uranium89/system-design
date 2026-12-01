import type { Readiness } from "@/domain/mastery/types";

export function ReadinessCard({ readiness }: { readiness: Readiness }) {
  return (
    <section
      aria-labelledby="readiness-heading"
      className="rounded-base border border-border bg-surface p-5"
    >
      <h2 id="readiness-heading" className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">
        Readiness
      </h2>
      <p className="mt-1 text-display font-semibold tracking-tight">{readiness.score} / 100</p>
      <p className="text-heading font-medium">{readiness.band}</p>
      <p className="mt-2 max-w-xl text-caption text-muted-foreground">
        Readiness is the mean mastery across the nine competencies. Each competency is your best
        score weighted by how much of the available practice you have covered.
      </p>
    </section>
  );
}
