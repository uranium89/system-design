import type { CompetencyId } from "@/domain/content/types";
import type { ScoreBand } from "@/domain/scoring/band";

export interface CompetencyMastery {
  competencyId: CompetencyId;
  mastery: number;
  attempted: number;
  available: number;
  bestScore: number | null;
  band: ScoreBand;
}

export interface Readiness {
  score: number;
  band: ScoreBand;
  weakest: CompetencyId[];
}

export interface MasteryInput {
  attempts: { challengeId: string; competencies: CompetencyId[]; total: number }[];
  curriculum: { challengeId: string; competencies: CompetencyId[] }[];
}
