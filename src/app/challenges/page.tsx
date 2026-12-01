import type { Metadata } from "next";
import Link from "next/link";

import { ChallengeCard } from "@/components/challenges/challenge-card";
import { FilterForm } from "@/components/challenges/filter-form";
import { listAttemptsForUser, type AttemptRow } from "@/db/repositories/attempts";
import {
  attemptStateFor,
  filterChallenges,
  type DifficultyFilter,
} from "@/domain/challenges/filter";
import { loadCurriculum } from "@/domain/content/load";
import { COMPETENCY_IDS, type CompetencyId, type Difficulty } from "@/domain/content/types";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Challenges",
  description: "Practice system design on real challenges with a visible, deterministic rubric.",
};

const difficulties: Difficulty[] = ["intro", "core", "advanced"];

function parseDifficulty(raw: string | string[] | undefined): DifficultyFilter {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return difficulties.includes(value as Difficulty) ? (value as Difficulty) : "all";
}

function parseCompetencies(raw: string | string[] | undefined): CompetencyId[] {
  const values = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return values.filter((value): value is CompetencyId =>
    (COMPETENCY_IDS as readonly string[]).includes(value),
  );
}

function groupAttempts(attempts: AttemptRow[]): Map<string, AttemptRow[]> {
  const grouped = new Map<string, AttemptRow[]>();
  for (const attempt of attempts) {
    const bucket = grouped.get(attempt.challengeId);
    if (bucket) bucket.push(attempt);
    else grouped.set(attempt.challengeId, [attempt]);
  }
  return grouped;
}

export default async function ChallengesPage({
  searchParams,
}: {
  searchParams: Promise<{ difficulty?: string | string[]; competency?: string | string[] }>;
}) {
  const params = await searchParams;
  const difficulty = parseDifficulty(params.difficulty);
  const competencies = parseCompetencies(params.competency);
  const hasFilters = difficulty !== "all" || competencies.length > 0;

  const [curriculum, user] = await Promise.all([loadCurriculum(), getCurrentUser()]);
  const challenges = filterChallenges(curriculum.challenges, { difficulty, competencies });
  const attempts = user ? await listAttemptsForUser(user.id) : [];
  const grouped = groupAttempts(attempts);

  return (
    <div className="flex flex-col gap-section">
      <header className="flex flex-col gap-2">
        <h1 className="text-display font-semibold tracking-tight">Challenges</h1>
        <p className="max-w-2xl text-body text-muted-foreground">
          Read the brief and the rubric before you draw. Every point maps to a named check, so the
          score is predictable.
        </p>
      </header>

      <FilterForm difficulty={difficulty} competencies={competencies} hasFilters={hasFilters} />

      {challenges.length === 0 ? (
        <div className="rounded-base border border-border bg-surface p-6">
          <p className="font-medium">No challenges match these filters.</p>
          <p className="mt-1 text-body text-muted-foreground">
            Try a different difficulty or fewer competencies.
          </p>
          <Link href="/challenges" className="mt-3 inline-block rounded-small underline">
            Clear filters
          </Link>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {challenges.map((challenge) => (
            <li key={challenge.id}>
              <ChallengeCard
                challenge={challenge}
                state={user ? attemptStateFor(grouped.get(challenge.id) ?? []) : undefined}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
