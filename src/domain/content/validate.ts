import type { Challenge, Lesson, Module } from "./types";

export interface ContentIssue {
  file: string;
  path: string;
  message: string;
}

export class ContentValidationError extends Error {
  readonly errors: ContentIssue[];

  constructor(errors: ContentIssue[]) {
    super(
      `Content validation failed with ${errors.length} error${errors.length === 1 ? "" : "s"}.`,
    );
    this.name = "ContentValidationError";
    this.errors = errors;
  }
}

export interface LessonSource {
  lesson: Lesson;
  file: string;
}

export interface ModuleSource {
  module: Module;
  file: string;
  lessons: LessonSource[];
}

export interface ChallengeSource {
  challenge: Challenge;
  file: string;
}

export interface CurriculumSources {
  modules: ModuleSource[];
  challenges: ChallengeSource[];
}

function groupBy<T, K>(items: readonly T[], key: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const k = key(item);
    const bucket = groups.get(k);
    if (bucket) bucket.push(item);
    else groups.set(k, [item]);
  }
  return groups;
}

/**
 * Cross-reference validation. Every problem is collected, never thrown one at
 * a time, so a contributor can fix a whole batch in one pass.
 */
export function validateCurriculum(sources: CurriculumSources, issues: ContentIssue[]): void {
  const moduleIds = new Set(sources.modules.map((source) => source.module.id));

  for (const [id, group] of groupBy(sources.modules, (source) => source.module.id)) {
    if (group.length > 1) {
      issues.push({
        file: group[0]!.file,
        path: "id",
        message: `Duplicate module id "${id}" in ${group.map((source) => source.file).join(", ")}.`,
      });
    }
  }

  for (const [id, group] of groupBy(sources.challenges, (source) => source.challenge.id)) {
    if (group.length > 1) {
      issues.push({
        file: group[0]!.file,
        path: "id",
        message: `Duplicate challenge id "${id}" in ${group.map((source) => source.file).join(", ")}.`,
      });
    }
  }

  const allLessons = sources.modules.flatMap((source) => source.lessons);

  for (const [id, group] of groupBy(allLessons, (source) => source.lesson.id)) {
    if (group.length > 1) {
      issues.push({
        file: group[0]!.file,
        path: "id",
        message: `Duplicate lesson id "${id}" in ${group.map((source) => source.file).join(", ")}.`,
      });
    }
  }

  for (const source of allLessons) {
    const { lesson } = source;
    if (!moduleIds.has(lesson.moduleId)) {
      issues.push({
        file: source.file,
        path: "moduleId",
        message: `Lesson references unknown module "${lesson.moduleId}".`,
      });
    }
  }

  for (const moduleSource of sources.modules) {
    for (const [order, group] of groupBy(moduleSource.lessons, (source) => source.lesson.order)) {
      if (group.length > 1) {
        issues.push({
          file: group[0]!.file,
          path: "order",
          message: `Duplicate lesson order ${order} in module "${moduleSource.module.id}": ${group
            .map((source) => source.file)
            .join(", ")}.`,
        });
      }
    }
  }

  for (const source of sources.challenges) {
    const { challenge } = source;
    const total = challenge.rubric.checks.reduce((sum, check) => sum + check.points, 0);
    if (total !== 100) {
      issues.push({
        file: source.file,
        path: "rubric.checks",
        message: `Rubric total is ${total}, expected 100 (challenge "${challenge.id}").`,
      });
    }

    for (const [id, group] of groupBy(challenge.rubric.checks, (check) => check.id)) {
      if (group.length > 1) {
        issues.push({
          file: source.file,
          path: "rubric.checks",
          message: `Duplicate rubric check id "${id}" in challenge "${challenge.id}".`,
        });
      }
    }

    if (challenge.requirements.length === 0) {
      issues.push({
        file: source.file,
        path: "requirements",
        message: `Challenge "${challenge.id}" must declare at least one requirement.`,
      });
    }

    if (challenge.targets.length === 0) {
      issues.push({
        file: source.file,
        path: "targets",
        message: `Challenge "${challenge.id}" must declare at least one target.`,
      });
    }
  }
}
