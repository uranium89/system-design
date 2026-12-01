import { z } from "zod";

import {
  COMPETENCY_IDS,
  NODE_KINDS,
  type Challenge,
  type Lesson,
  type Module,
} from "./types";

const competencySchema = z.enum(COMPETENCY_IDS);
const nodeKindSchema = z.enum(NODE_KINDS);

const baseCheck = {
  id: z.string().min(1),
  points: z.number().int().min(1),
  description: z.string().min(1),
};

export const rubricCheckSchema = z.discriminatedUnion("kind", [
  z
    .object({
      ...baseCheck,
      kind: z.literal("requires-node"),
      nodeKind: nodeKindSchema,
      minCount: z.number().int().min(1),
    })
    .strict(),
  z
    .object({
      ...baseCheck,
      kind: z.literal("forbids-node"),
      nodeKind: nodeKindSchema,
    })
    .strict(),
  z
    .object({
      ...baseCheck,
      kind: z.literal("requires-edge"),
      fromKind: nodeKindSchema,
      toKind: nodeKindSchema,
    })
    .strict(),
  z
    .object({
      ...baseCheck,
      kind: z.literal("requires-path"),
      fromKind: nodeKindSchema,
      toKind: nodeKindSchema,
    })
    .strict(),
  z
    .object({
      ...baseCheck,
      kind: z.literal("max-count"),
      nodeKind: nodeKindSchema,
      max: z.number().int().min(0),
    })
    .strict(),
  z
    .object({
      ...baseCheck,
      kind: z.literal("requires-label"),
      nodeKind: nodeKindSchema,
      anyOf: z.array(z.string().min(1)).min(1),
    })
    .strict(),
]);

export const rubricSchema = z
  .object({
    version: z.string().min(1),
    checks: z.array(rubricCheckSchema).min(1),
  })
  .strict();

export const lessonSchema = z
  .object({
    id: z.string().min(1),
    moduleId: z.string().min(1),
    order: z.number().int().min(1),
    title: z.string().min(1),
    summary: z.string().min(1),
    minutes: z.number().int().min(1).max(60),
    competencies: z.array(competencySchema).min(1),
    body: z.string(),
  })
  .strict();

export const moduleSchema = z
  .object({
    id: z.string().min(1),
    order: z.number().int().min(1),
    title: z.string().min(1),
    summary: z.string().min(1),
    competencies: z.array(competencySchema).min(1),
    lessons: z.array(lessonSchema),
  })
  .strict();

export const challengeSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    difficulty: z.enum(["intro", "core", "advanced"]),
    estimatedMinutes: z.number().int().min(1),
    competencies: z.array(competencySchema).min(1),
    requirements: z.array(z.string().min(1)),
    targets: z.array(
      z
        .object({
          label: z.string().min(1),
          value: z.string().min(1),
        })
        .strict(),
    ),
    constraints: z.array(z.string().min(1)),
    brief: z.string(),
    rubric: rubricSchema,
  })
  .strict();

/** Frontmatter of a lesson .mdx file. `id` and `moduleId` may be omitted. */
export const lessonFileSchema = z
  .object({
    id: z.string().min(1).optional(),
    moduleId: z.string().min(1).optional(),
    order: z.number().int().min(1),
    title: z.string().min(1),
    summary: z.string().min(1),
    minutes: z.number().int().min(1).max(60),
    competencies: z.array(competencySchema).min(1),
  })
  .strict();

/** Shape of module.json (lessons are discovered from the lessons/ directory). */
export const moduleFileSchema = moduleSchema.omit({ lessons: true });

/** Shape of challenge.json (the brief body lives in brief.mdx). */
export const challengeFileSchema = challengeSchema.omit({ brief: true });

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
  ? true
  : false;
type Assert<T extends true> = T;

// Compile-time proof that the schemas and the public types cannot drift.
type _LessonMatches = Assert<Equal<Lesson, z.infer<typeof lessonSchema>>>;
type _ModuleMatches = Assert<Equal<Module, z.infer<typeof moduleSchema>>>;
type _ChallengeMatches = Assert<Equal<Challenge, z.infer<typeof challengeSchema>>>;

/** Exported only so the parity assertions above stay referenced. */
export type SchemaParity = [_LessonMatches, _ModuleMatches, _ChallengeMatches];
