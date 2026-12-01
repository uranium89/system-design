import type { RubricCheck } from "@/domain/content/types";
import { parseDesignGraph } from "@/domain/graph/schema";
import type { DesignGraph } from "@/domain/graph/types";

import { runRule } from "./rules";
import { RubricError, type CheckResult, type ScoreResult } from "./types";

function validateRubric(rubric: { version: string; checks: RubricCheck[] }): void {
  const ids = new Set<string>();
  let total = 0;

  for (const check of rubric.checks) {
    if (ids.has(check.id)) throw new RubricError(`Duplicate rubric check id "${check.id}".`);
    ids.add(check.id);
    if (!Number.isInteger(check.points) || check.points < 1) {
      throw new RubricError(`Check "${check.id}" must award at least 1 point.`);
    }
    total += check.points;
  }

  if (total !== 100) {
    throw new RubricError(`Rubric points total ${total}, expected 100.`);
  }
}

export function evaluateDesign(
  input: DesignGraph,
  rubric: { version: string; checks: RubricCheck[] },
): ScoreResult {
  validateRubric(rubric);
  const graph = parseDesignGraph(input);

  const checks: CheckResult[] = rubric.checks.map((check) => {
    const outcome = runRule(graph, check);
    return {
      checkId: check.id,
      kind: check.kind,
      description: check.description,
      passed: outcome.passed,
      awarded: outcome.passed ? check.points : 0,
      maxPoints: check.points,
      rationale: outcome.rationale,
    };
  });

  return {
    total: checks.reduce((sum, check) => sum + check.awarded, 0),
    maxTotal: 100,
    checks,
    rubricVersion: rubric.version,
  };
}
