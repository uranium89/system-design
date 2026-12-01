import Link from "next/link";

import type { CompetencyId } from "@/domain/content/types";
import type { Readiness } from "@/domain/mastery/types";

export function WeakestList({
  readiness,
  challengeFor,
}: {
  readiness: Readiness;
  challengeFor: (competencyId: CompetencyId) => { id: string; title: string } | null;
}) {
  return (
    <section aria-labelledby="weakest-heading" className="flex flex-col gap-2">
      <h2 id="weakest-heading" className="text-heading font-semibold">
        Focus next
      </h2>
      <ul aria-label="Weakest competencies" className="flex flex-col gap-2">
        {readiness.weakest.map((competencyId) => {
          const challenge = challengeFor(competencyId);
          return (
            <li key={competencyId} className="rounded-base border border-border bg-surface px-4 py-2">
              <p className="font-medium">{competencyId}</p>
              {challenge ? (
                <Link href={`/challenges/${challenge.id}`} className="rounded-small text-caption underline">
                  Practice with {challenge.title}
                </Link>
              ) : (
                <p className="text-caption text-muted-foreground">No challenge covers this yet.</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
