import { describe, expect, it } from "vitest";

import { COMPETENCY_IDS, type CompetencyId } from "@/domain/content/types";
import { computeMastery, computeReadiness } from "@/domain/mastery/compute";
import type { CompetencyMastery, MasteryInput } from "@/domain/mastery/types";
import { scoreBand } from "@/domain/scoring/band";

function input(attempts: MasteryInput["attempts"], curriculum: MasteryInput["curriculum"]): MasteryInput {
  return { attempts, curriculum };
}

function row(rows: CompetencyMastery[], competencyId: CompetencyId): CompetencyMastery {
  const found = rows.find((item) => item.competencyId === competencyId);
  if (!found) throw new Error("missing competency");
  return found;
}

describe("computeMastery", () => {
  it("returns nine rows in canonical order with zero mastery when there are no attempts", () => {
    const rows = computeMastery(input([], []));
    expect(rows).toHaveLength(9);
    expect(rows.map((item) => item.competencyId)).toEqual([...COMPETENCY_IDS]);
    expect(rows.every((item) => item.mastery === 0)).toBe(true);
    expect(rows.every((item) => item.attempted === 0)).toBe(true);
  });

  it("uses the best score at full coverage", () => {
    const rows = computeMastery(
      input(
        [{ challengeId: "a", competencies: ["storage"], total: 80 }],
        [{ challengeId: "a", competencies: ["storage"] }],
      ),
    );
    expect(row(rows, "storage").mastery).toBe(80);
    expect(row(rows, "storage").bestScore).toBe(80);
  });

  it("weights the best score by coverage", () => {
    const rows = computeMastery(
      input(
        [{ challengeId: "a", competencies: ["storage"], total: 80 }],
        [
          { challengeId: "a", competencies: ["storage"] },
          { challengeId: "b", competencies: ["storage"] },
        ],
      ),
    );
    expect(row(rows, "storage").mastery).toBe(60);
  });

  it("keeps the best score and one attempted challenge across two submissions", () => {
    const rows = computeMastery(
      input(
        [
          { challengeId: "a", competencies: ["storage"], total: 60 },
          { challengeId: "a", competencies: ["storage"], total: 90 },
        ],
        [{ challengeId: "a", competencies: ["storage"] }],
      ),
    );
    expect(row(rows, "storage").bestScore).toBe(90);
    expect(row(rows, "storage").attempted).toBe(1);
    expect(row(rows, "storage").mastery).toBe(90);
  });

  it("does not divide by zero when no challenge covers a competency", () => {
    const rows = computeMastery(
      input(
        [{ challengeId: "a", competencies: ["api"], total: 80 }],
        [{ challengeId: "a", competencies: ["api"] }],
      ),
    );
    expect(row(rows, "security").available).toBe(0);
    expect(row(rows, "security").mastery).toBe(0);
  });
});

describe("computeReadiness", () => {
  function synthetic(): CompetencyMastery[] {
    return COMPETENCY_IDS.map((competencyId, index) => {
      const mastery = index * 10;
      return {
        competencyId,
        mastery,
        attempted: 0,
        available: 0,
        bestScore: null,
        band: scoreBand(mastery),
      };
    });
  }

  it("returns the rounded mean and the three lowest competencies", () => {
    const readiness = computeReadiness(synthetic());
    expect(readiness.score).toBe(40);
    expect(readiness.band).toBe("Practicing");
    expect(readiness.weakest).toEqual([...COMPETENCY_IDS].slice(0, 3));
  });

  it("returns zero and Foundation for no rows", () => {
    expect(computeReadiness([])).toEqual({ score: 0, band: "Foundation", weakest: [] });
  });
});
