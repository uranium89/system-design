import type { RubricCheck } from "@/domain/content/types";

export interface CheckResult {
  checkId: string;
  kind: RubricCheck["kind"];
  description: string;
  passed: boolean;
  awarded: number;
  maxPoints: number;
  rationale: string;
}

export interface ScoreResult {
  total: number;
  maxTotal: number;
  checks: CheckResult[];
  rubricVersion: string;
}

export interface RuleOutcome {
  passed: boolean;
  rationale: string;
}

export class RubricError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RubricError";
  }
}
