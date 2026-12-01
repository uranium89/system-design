import * as fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import type { ZodError } from "zod";

import { challengeFileSchema, lessonFileSchema, moduleFileSchema } from "./schemas";
import { COMPETENCY_IDS, type Challenge, type Curriculum, type Lesson, type Module } from "./types";
import {
  ContentValidationError,
  validateCurriculum,
  type ChallengeSource,
  type ContentIssue,
  type LessonSource,
  type ModuleSource,
} from "./validate";

const cache = new Map<string, Promise<Curriculum>>();

export function resetCurriculumCache(): void {
  cache.clear();
}

/**
 * Loads and validates the whole curriculum. Reads the filesystem once per
 * process and root directory; later calls resolve from the cache.
 */
export async function loadCurriculum(rootDir: string = process.cwd()): Promise<Curriculum> {
  const root = path.resolve(rootDir);
  const cached = cache.get(root);
  if (cached) return cached;

  const pending = buildCurriculum(root);
  cache.set(root, pending);
  try {
    return await pending;
  } catch (error) {
    cache.delete(root);
    throw error;
  }
}

async function buildCurriculum(root: string): Promise<Curriculum> {
  const issues: ContentIssue[] = [];
  const contentDir = path.join(root, "content");

  const moduleSources = await readModules(contentDir, root, issues);
  const challengeSources = await readChallenges(contentDir, root, issues);

  validateCurriculum({ modules: moduleSources, challenges: challengeSources }, issues);

  if (issues.length > 0) throw new ContentValidationError(issues);

  const modules: Module[] = moduleSources
    .map((source) => ({
      ...source.module,
      lessons: [...source.lessons.map((lessonSource) => lessonSource.lesson)].sort(byOrder),
    }))
    .sort(byOrder);

  const challenges: Challenge[] = challengeSources.map((source) => source.challenge);

  return {
    modules,
    challenges,
    lessonsById: new Map(modules.flatMap((module) => module.lessons.map((lesson) => [lesson.id, lesson] as const))),
    challengeById: new Map(challenges.map((challenge) => [challenge.id, challenge] as const)),
    competencies: COMPETENCY_IDS,
  };
}

async function readModules(
  contentDir: string,
  root: string,
  issues: ContentIssue[],
): Promise<ModuleSource[]> {
  const modulesDir = path.join(contentDir, "modules");
  const moduleNames = await listDirectories(modulesDir);
  const sources: ModuleSource[] = [];

  for (const name of moduleNames) {
    const moduleDir = path.join(modulesDir, name);
    const moduleFile = path.join(moduleDir, "module.json");
    const relativeModuleFile = path.relative(root, moduleFile);

    const raw = await readJson(moduleFile, relativeModuleFile, issues);
    if (raw === undefined) continue;

    const parsed = moduleFileSchema.safeParse(raw);
    if (!parsed.success) {
      pushZodIssues(issues, relativeModuleFile, parsed.error);
      continue;
    }

    if (parsed.data.id !== name) {
      issues.push({
        file: relativeModuleFile,
        path: "id",
        message: `Module id "${parsed.data.id}" must match its directory name "${name}".`,
      });
    }

    const moduleRecord: Module = { ...parsed.data, lessons: [] };
    const lessons = await readLessons(moduleDir, moduleRecord.id, root, issues);
    moduleRecord.lessons = lessons.map((source) => source.lesson);

    sources.push({ module: moduleRecord, file: relativeModuleFile, lessons });
  }

  return sources;
}

async function readLessons(
  moduleDir: string,
  moduleId: string,
  root: string,
  issues: ContentIssue[],
): Promise<LessonSource[]> {
  const lessonsDir = path.join(moduleDir, "lessons");
  const fileNames = await listFiles(lessonsDir, ".mdx");
  const sources: LessonSource[] = [];

  for (const fileName of fileNames) {
    const file = path.join(lessonsDir, fileName);
    const relativeFile = path.relative(root, file);
    const text = await readText(file, relativeFile, issues);
    if (text === undefined) continue;

    let frontmatter: unknown;
    let body: string;
    try {
      const parsed = matter(text);
      frontmatter = parsed.data;
      body = parsed.content;
    } catch (error) {
      issues.push({
        file: relativeFile,
        path: "$",
        message: `Invalid frontmatter: ${errorMessage(error)}`,
      });
      continue;
    }

    const parsed = lessonFileSchema.safeParse(frontmatter);
    if (!parsed.success) {
      pushZodIssues(issues, relativeFile, parsed.error);
      continue;
    }

    const slug = path.basename(fileName, ".mdx");
    const lesson: Lesson = {
      ...parsed.data,
      id: parsed.data.id ?? `${moduleId}/${slug}`,
      moduleId: parsed.data.moduleId ?? moduleId,
      body,
    };

    sources.push({ lesson, file: relativeFile });
  }

  return sources;
}

async function readChallenges(
  contentDir: string,
  root: string,
  issues: ContentIssue[],
): Promise<ChallengeSource[]> {
  const challengesDir = path.join(contentDir, "challenges");
  const challengeNames = await listDirectories(challengesDir);
  const sources: ChallengeSource[] = [];

  for (const name of challengeNames) {
    const challengeDir = path.join(challengesDir, name);
    const challengeFile = path.join(challengeDir, "challenge.json");
    const relativeChallengeFile = path.relative(root, challengeFile);

    const raw = await readJson(challengeFile, relativeChallengeFile, issues);
    if (raw === undefined) continue;

    const parsed = challengeFileSchema.safeParse(raw);
    if (!parsed.success) {
      pushZodIssues(issues, relativeChallengeFile, parsed.error);
      continue;
    }

    if (parsed.data.id !== name) {
      issues.push({
        file: relativeChallengeFile,
        path: "id",
        message: `Challenge id "${parsed.data.id}" must match its directory name "${name}".`,
      });
    }

    const briefFile = path.join(challengeDir, "brief.mdx");
    const relativeBriefFile = path.relative(root, briefFile);
    const brief = (await readText(briefFile, relativeBriefFile, issues)) ?? "";

    sources.push({
      challenge: { ...parsed.data, brief },
      file: relativeChallengeFile,
    });
  }

  return sources;
}

async function readJson(
  file: string,
  relativeFile: string,
  issues: ContentIssue[],
): Promise<unknown | undefined> {
  const text = await readText(file, relativeFile, issues);
  if (text === undefined) return undefined;

  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    issues.push({
      file: relativeFile,
      path: "$",
      message: `Invalid JSON: ${errorMessage(error)}`,
    });
    return undefined;
  }
}

async function readText(
  file: string,
  relativeFile: string,
  issues: ContentIssue[],
): Promise<string | undefined> {
  try {
    return await fs.readFile(file, "utf8");
  } catch (error) {
    issues.push({
      file: relativeFile,
      path: "$",
      message: `Cannot read file: ${errorMessage(error)}`,
    });
    return undefined;
  }
}

async function listDirectories(dir: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

async function listFiles(dir: string, extension: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(extension))
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

function pushZodIssues(issues: ContentIssue[], file: string, error: ZodError): void {
  for (const issue of error.issues) {
    issues.push({
      file,
      path: issue.path.length > 0 ? issue.path.join(".") : "$",
      message: issue.message,
    });
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function byOrder<T extends { order: number }>(a: T, b: T): number {
  return a.order - b.order;
}
