import { COMPETENCY_IDS, type CompetencyId } from "@/domain/content/types";
import { scoreBand } from "@/domain/scoring/band";

import type { CompetencyMastery, MasteryInput, Readiness } from "./types";

export function computeMastery(input: MasteryInput): CompetencyMastery[] {
  return COMPETENCY_IDS.map((competencyId) => {
    const relevant = input.attempts.filter((attempt) => attempt.competencies.includes(competencyId));
    const bestScore =
      relevant.length === 0 ? null : Math.max(...relevant.map((attempt) => attempt.total));

    const attempted = new Set(relevant.map((attempt) => attempt.challengeId)).size;
    const available = new Set(
      input.curriculum
        .filter((challenge) => challenge.competencies.includes(competencyId))
        .map((challenge) => challenge.challengeId),
    ).size;

    const coverage = available === 0 ? 0 : attempted / available;
    const mastery =
      bestScore === null ? 0 : Math.round(bestScore * (0.5 + 0.5 * coverage));

    return {
      competencyId,
      mastery,
      attempted,
      available,
      bestScore,
      band: scoreBand(mastery),
    };
  });
}

export function computeReadiness(rows: CompetencyMastery[]): Readiness {
  if (rows.length === 0) {
    return { score: 0, band: scoreBand(0), weakest: [] };
  }

  const score = Math.round(rows.reduce((sum, row) => sum + row.mastery, 0) / rows.length);
  const order = new Map<CompetencyId, number>(
    COMPETENCY_IDS.map((competencyId, index) => [competencyId, index]),
  );

  const weakest = [...rows]
    .sort(
      (a, b) =>
        a.mastery - b.mastery ||
        (order.get(a.competencyId) ?? 0) - (order.get(b.competencyId) ?? 0),
    )
    .slice(0, 3)
    .map((row) => row.competencyId);

  return { score, band: scoreBand(score), weakest };
}
