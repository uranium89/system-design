import type { Metadata } from "next";
import Link from "next/link";

import { CompetencyBar } from "@/components/dashboard/competency-bar";
import { ReadinessCard } from "@/components/dashboard/readiness-card";
import { RecentAttempts } from "@/components/dashboard/recent-attempts";
import { WeakestList } from "@/components/dashboard/weakest-list";
import { buttonVariants } from "@/components/ui/button";
import { listScoredAttemptsForUser } from "@/db/repositories/mastery";
import { loadCurriculum } from "@/domain/content/load";
import { computeMastery, computeReadiness } from "@/domain/mastery/compute";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Competency mastery, readiness and the gap to close next.",
};

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  const [curriculum, scored] = await Promise.all([
    loadCurriculum(),
    listScoredAttemptsForUser(user.id),
  ]);

  const attempts = scored.flatMap((attempt) => {
    const challenge = curriculum.challengeById.get(attempt.challengeId);
    if (!challenge) return [];
    return [
      {
        challengeId: attempt.challengeId,
        competencies: challenge.competencies,
        total: attempt.total,
      },
    ];
  });

  const rows = computeMastery({
    attempts,
    curriculum: curriculum.challenges.map((challenge) => ({
      challengeId: challenge.id,
      competencies: challenge.competencies,
    })),
  });
  const readiness = computeReadiness(rows);
  const firstChallenge = curriculum.challenges[0];

  return (
    <div className="flex flex-col gap-section">
      <header className="flex flex-col gap-2">
        <h1 className="text-display font-semibold tracking-tight">Dashboard</h1>
        <p className="max-w-2xl text-body text-muted-foreground">
          Your best score in each competency, weighted by how much of the available practice you
          have covered.
        </p>
      </header>

      {scored.length === 0 ? (
        <div className="rounded-base border border-border bg-surface p-5">
          <p className="font-medium">You have not scored a challenge yet.</p>
          <p className="mt-1 text-body text-muted-foreground">
            Start with the foundations: read the brief, draw a design, and submit it.
          </p>
          {firstChallenge ? (
            <Link
              href={`/challenges/${firstChallenge.id}`}
              className={`mt-3 ${buttonVariants({ size: "md" })}`}
            >
              Start with the foundations
            </Link>
          ) : null}
        </div>
      ) : null}

      <ReadinessCard readiness={readiness} />

      <section aria-labelledby="competency-heading" className="flex flex-col gap-2">
        <h2 id="competency-heading" className="text-heading font-semibold">
          Competencies
        </h2>
        <ul aria-label="Competency mastery" className="flex flex-col">
          {rows.map((row) => (
            <CompetencyBar key={row.competencyId} row={row} />
          ))}
        </ul>
      </section>

      <WeakestList
        readiness={readiness}
        challengeFor={(competencyId) => {
          const challenge = curriculum.challenges.find((item) =>
            item.competencies.includes(competencyId),
          );
          return challenge ? { id: challenge.id, title: challenge.title } : null;
        }}
      />

      <RecentAttempts
        attempts={scored.slice(0, 5)}
        titleFor={(challengeId) => curriculum.challengeById.get(challengeId)?.title ?? challengeId}
      />
    </div>
  );
}
