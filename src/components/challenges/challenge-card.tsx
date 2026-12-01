import Link from "next/link";

import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type { AttemptState } from "@/domain/challenges/filter";
import type { Challenge } from "@/domain/content/types";

const stateLabels: Record<AttemptState, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  submitted: "Submitted",
};

export function ChallengeCard({
  challenge,
  state,
}: {
  challenge: Challenge;
  state?: AttemptState;
}) {
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3">
        <CardTitle>
          <Link href={`/challenges/${challenge.id}`} className="rounded-small hover:underline">
            {challenge.title}
          </Link>
        </CardTitle>
        {state ? (
          <span className="shrink-0 rounded-small border border-border px-2 py-0.5 text-caption">
            {stateLabels[state]}
          </span>
        ) : null}
      </div>
      <CardDescription className="mt-1">
        {challenge.difficulty} · {challenge.estimatedMinutes} min
      </CardDescription>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Competencies">
        {challenge.competencies.map((competency) => (
          <li key={competency} className="rounded-small border border-border px-2 py-0.5 text-caption">
            {competency}
          </li>
        ))}
      </ul>
    </Card>
  );
}
