import Link from "next/link";

import type { ScoredAttemptRow } from "@/db/repositories/mastery";

export function RecentAttempts({
  attempts,
  titleFor,
}: {
  attempts: ScoredAttemptRow[];
  titleFor: (challengeId: string) => string;
}) {
  return (
    <section aria-labelledby="recent-heading" className="flex flex-col gap-2">
      <h2 id="recent-heading" className="text-heading font-semibold">
        Recent attempts
      </h2>
      {attempts.length === 0 ? (
        <p className="text-body text-muted-foreground">No scored attempts yet.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {attempts.map((attempt) => (
            <li key={attempt.attemptId}>
              <Link
                href={`/challenges/${attempt.challengeId}/attempts/${attempt.attemptId}`}
                className="flex items-baseline justify-between gap-4 rounded-base border border-border bg-surface px-4 py-2 hover:bg-muted"
              >
                <span className="font-medium">{titleFor(attempt.challengeId)}</span>
                <span className="text-caption text-muted-foreground">
                  {attempt.total} / 100 · {new Date(attempt.createdAt).toLocaleDateString()}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
