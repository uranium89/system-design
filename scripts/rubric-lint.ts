import type { Challenge } from "../src/domain/content/types";

const KNOWN_KINDS = new Set([
  "requires-node",
  "forbids-node",
  "requires-edge",
  "requires-path",
  "max-count",
  "requires-label",
]);

export interface RubricLintResult {
  errors: string[];
  warnings: string[];
}

export function lintRubric(challenge: Challenge): RubricLintResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const checks = challenge.rubric.checks;
  const total = checks.reduce((sum, check) => sum + check.points, 0);

  if (total !== 100) {
    errors.push(`Challenge "${challenge.id}" rubric totals ${total}, expected 100.`);
  }
  if (checks.length < 3) {
    errors.push(
      `Challenge "${challenge.id}" needs at least 3 checks, found ${checks.length}.`,
    );
  }

  const ids = new Set<string>();
  for (const check of checks) {
    if (ids.has(check.id)) {
      errors.push(`Challenge "${challenge.id}" has a duplicate check id "${check.id}".`);
    }
    ids.add(check.id);
    if (!KNOWN_KINDS.has(check.kind as string)) {
      errors.push(`Challenge "${challenge.id}" has unknown check kind "${check.kind as string}".`);
    }
  }

  const pairs = new Map<string, number>();
  for (const check of checks) {
    if (!("nodeKind" in check)) continue;
    const key = `${check.kind}:${check.nodeKind}`;
    pairs.set(key, (pairs.get(key) ?? 0) + 1);
  }
  for (const [key, count] of pairs) {
    if (count > 1) {
      warnings.push(
        `Challenge "${challenge.id}" has ${count} checks on ${key}; consider varying the design decision.`,
      );
    }
  }

  if (!checks.some((check) => check.kind === "forbids-node")) {
    warnings.push(
      `Challenge "${challenge.id}" has no forbids-node check; consider naming a design that should be rejected.`,
    );
  }

  for (const check of checks) {
    if (check.description.trim().length < 10) {
      warnings.push(
        `Challenge "${challenge.id}" check "${check.id}" has a very short description; write what decision it rewards.`,
      );
    }
  }

  return { errors, warnings };
}
