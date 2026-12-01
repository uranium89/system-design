import type { CheckResult } from "@/domain/scoring/types";

export function CheckList({ checks }: { checks: CheckResult[] }) {
  return (
    <section aria-labelledby="checks-heading" className="flex flex-col gap-3">
      <h2 id="checks-heading" className="text-heading font-semibold">
        Checks
      </h2>
      <ol className="flex flex-col gap-2">
        {checks.map((check) => (
          <li
            key={check.checkId}
            className="flex flex-col gap-1 rounded-base border border-border bg-surface px-4 py-3"
          >
            <div className="flex items-start justify-between gap-4">
              <p className="font-medium">{check.description}</p>
              <span className="shrink-0 font-mono text-caption">
                {check.awarded} / {check.maxPoints} pts
              </span>
            </div>
            <p className={check.passed ? "text-caption text-success" : "text-caption text-destructive"}>
              {check.passed ? "Pass" : "Fail"}
            </p>
            <p className="text-caption text-muted-foreground">{check.rationale}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
