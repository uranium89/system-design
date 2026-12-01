export const COMPETENCY_IDS = [
  "scalability",
  "storage",
  "caching",
  "consistency",
  "messaging",
  "reliability",
  "api",
  "security",
  "observability",
] as const;

export type CompetencyId = (typeof COMPETENCY_IDS)[number];

export const NODE_KINDS = [
  "client",
  "gateway",
  "service",
  "cache",
  "database",
  "queue",
  "storage",
  "worker",
  "external",
] as const;

export type NodeKind = (typeof NODE_KINDS)[number];

export interface Lesson {
  id: string;
  moduleId: string;
  order: number;
  title: string;
  summary: string;
  minutes: number;
  competencies: CompetencyId[];
  body: string;
}

export interface Module {
  id: string;
  order: number;
  title: string;
  summary: string;
  competencies: CompetencyId[];
  lessons: Lesson[];
}

export type RubricCheck =
  | {
      id: string;
      kind: "requires-node";
      points: number;
      description: string;
      nodeKind: NodeKind;
      minCount: number;
    }
  | {
      id: string;
      kind: "forbids-node";
      points: number;
      description: string;
      nodeKind: NodeKind;
    }
  | {
      id: string;
      kind: "requires-edge";
      points: number;
      description: string;
      fromKind: NodeKind;
      toKind: NodeKind;
    }
  | {
      id: string;
      kind: "requires-path";
      points: number;
      description: string;
      fromKind: NodeKind;
      toKind: NodeKind;
    }
  | {
      id: string;
      kind: "max-count";
      points: number;
      description: string;
      nodeKind: NodeKind;
      max: number;
    }
  | {
      id: string;
      kind: "requires-label";
      points: number;
      description: string;
      nodeKind: NodeKind;
      anyOf: string[];
    };

export type Difficulty = "intro" | "core" | "advanced";

export interface ChallengeTarget {
  label: string;
  value: string;
}

export interface Challenge {
  id: string;
  title: string;
  difficulty: Difficulty;
  estimatedMinutes: number;
  competencies: CompetencyId[];
  requirements: string[];
  targets: ChallengeTarget[];
  constraints: string[];
  brief: string;
  rubric: { version: string; checks: RubricCheck[] };
}

export interface Curriculum {
  modules: Module[];
  challenges: Challenge[];
  lessonsById: ReadonlyMap<string, Lesson>;
  challengeById: ReadonlyMap<string, Challenge>;
  competencies: readonly CompetencyId[];
}
