import type { Challenge, CompetencyId, Difficulty } from "@/domain/content/types";

export type DifficultyFilter = Difficulty | "all";

export interface ChallengeFilters {
  difficulty: DifficultyFilter;
  competencies: CompetencyId[];
}

export type AttemptState = "not_started" | "in_progress" | "submitted";

export function filterChallenges(
  challenges: readonly Challenge[],
  filters: ChallengeFilters,
): Challenge[] {
  return challenges.filter((challenge) => {
    if (filters.difficulty !== "all" && challenge.difficulty !== filters.difficulty) return false;
    return filters.competencies.every((competency) => challenge.competencies.includes(competency));
  });
}

export function attemptStateFor(attempts: readonly { status: string }[]): AttemptState {
  if (attempts.some((attempt) => attempt.status === "draft")) return "in_progress";
  if (attempts.length > 0) return "submitted";
  return "not_started";
}
