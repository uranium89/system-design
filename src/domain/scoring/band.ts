export type ScoreBand = "Foundation" | "Practicing" | "Interview ready" | "Strong";

export function scoreBand(total: number): ScoreBand {
  if (total < 40) return "Foundation";
  if (total < 70) return "Practicing";
  if (total < 85) return "Interview ready";
  return "Strong";
}
