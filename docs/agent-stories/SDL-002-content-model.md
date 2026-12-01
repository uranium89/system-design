# SDL-002 Build the curriculum content model and loader

> **Assumptions:** content lives in `content/` as files (ADR-005); rubric checks must be
> evaluable on a node/edge graph (ADR-004/006). No UI in this story — it produces data that
> SDL-004, SDL-006, and SDL-008 consume.
> **Phase:** 0 · **Milestone:** M0 · **Depends on:** SDL-001

## A. STORY

### 1. Goal
As a content contributor, I want a typed, validated curriculum format with a loader, so that a
malformed lesson or rubric fails CI instead of reaching a learner, and every other feature reads
content through one contract.

### 2. Background
Twelve modules, ~40 lessons, and 12 challenges will be authored as files. Three later stories
consume them: browsing (SDL-004), challenge briefs (SDL-006), and scoring (SDL-008). Without a
single schema and loader, each would parse files its own way and drift.

### 3. Technical context
- Node 22, TypeScript strict, `zod` for schemas, `gray-matter` for MDX frontmatter.
- Loader reads the filesystem at build/request time; no database.
- Target tree:

```
content/
  modules/01-foundations/module.json
  modules/01-foundations/lessons/01-latency-numbers.mdx
  content.config.ts              # module registry order (optional, see A.5.4)
  challenges/url-shortener/challenge.json
  challenges/url-shortener/brief.mdx
src/domain/content/
  types.ts                       # exported types below
  schemas.ts                     # zod schemas mirroring types.ts
  load.ts                        # loadCurriculum()
  validate.ts                    # cross-reference validation
  __fixtures__/                  # small valid + invalid fixtures
scripts/validate-content.ts      # CLI entry for pnpm content:validate
tests/unit/content-loader.test.ts
```

- Reference for style: `src/domain/**` is pure; it may import `node:fs` **only** in `load.ts`.

### 4. API / interface contract
```ts
export type CompetencyId =
  | "scalability" | "storage" | "caching" | "consistency" | "messaging"
  | "reliability" | "api" | "security" | "observability";

export type NodeKind =
  | "client" | "gateway" | "service" | "cache" | "database"
  | "queue" | "storage" | "worker" | "external";

export interface Lesson {
  id: string;            // "01-foundations/01-latency-numbers"
  moduleId: string;
  order: number;
  title: string;
  summary: string;
  minutes: number;       // 1..60
  competencies: CompetencyId[];
  body: string;          // raw MDX body
}

export interface Module {
  id: string;            // "01-foundations"
  order: number;
  title: string;
  summary: string;
  competencies: CompetencyId[];
  lessons: Lesson[];
}

export type RubricCheck =
  | { id: string; kind: "requires-node"; points: number; description: string; nodeKind: NodeKind; minCount: number }
  | { id: string; kind: "forbids-node"; points: number; description: string; nodeKind: NodeKind }
  | { id: string; kind: "requires-edge"; points: number; description: string; fromKind: NodeKind; toKind: NodeKind }
  | { id: string; kind: "requires-path"; points: number; description: string; fromKind: NodeKind; toKind: NodeKind }
  | { id: string; kind: "max-count"; points: number; description: string; nodeKind: NodeKind; max: number }
  | { id: string; kind: "requires-label"; points: number; description: string; nodeKind: NodeKind; anyOf: string[] };

export interface Challenge {
  id: string;            // "url-shortener"
  title: string;
  difficulty: "intro" | "core" | "advanced";
  estimatedMinutes: number;
  competencies: CompetencyId[];
  requirements: string[];
  targets: { label: string; value: string }[];
  constraints: string[];
  brief: string;         // raw MDX body
  rubric: { version: string; checks: RubricCheck[] };  // checks total 100 points
}

export interface Curriculum {
  modules: Module[];
  challenges: Challenge[];
  lessonsById: ReadonlyMap<string, Lesson>;
  challengeById: ReadonlyMap<string, Challenge>;
  competencies: readonly CompetencyId[];
}

export async function loadCurriculum(rootDir?: string): Promise<Curriculum>;
// Throws ContentValidationError with { file, path, message }[] when invalid.
```
Rules the schemas enforce: `order` unique per collection; `points` integers ≥ 1; rubric checks
sum to exactly 100; `competencies` non-empty; `id` matches the directory name; `minutes` ≤ 60.

### 5. Requirements
1. `loadCurriculum()` reads `content/modules/*/module.json` and `content/challenges/*/challenge.json`,
   parses each with zod, sorts modules and lessons by `order`, and returns the shape in A.4.
2. Cross-reference validation rejects: a lesson referencing an unknown module; a duplicate
   lesson or challenge `id`; a rubric whose points do not total 100; a challenge with no
   `requirements` or no `targets`.
3. Errors are collected, not thrown one at a time; the thrown error lists every problem with
   file path and field path.
4. `pnpm content:validate` prints a table of module/challenge counts and exits `1` on any error,
   `0` on success.
5. Sample content ships in this story: module `01-foundations` with 2 lessons, and challenge
   `url-shortener` with 6 rubric checks totalling 100 points.
6. The loader caches the parsed curriculum per process (a module-level promise) and exposes
   `resetCurriculumCache()` for tests.
7. No file reads at module import time — only when `loadCurriculum()` is called.

### 6. Acceptance criteria
- [ ] `pnpm content:validate` exits 0 on the committed content and prints `1 module, 2 lessons, 1 challenge`.
- [ ] Adding a rubric check that pushes the total to 99 makes `content:validate` exit 1 and name the challenge and the total.
- [ ] A lesson file with `order` duplicated inside its module produces exactly one error per duplicate, with both file paths.
- [ ] `loadCurriculum()` returns lessons sorted by `order`, not by filename.
- [ ] Two consecutive `loadCurriculum()` calls read the filesystem once (assert with a spy on `readFile`).
- [ ] Unit tests cover: valid load, missing field, bad competency id, points ≠ 100, duplicate id, unknown module reference.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` pass.

### 7. Constraints
- May use: `zod`, `gray-matter`, `node:fs/promises`, `node:path`, `vitest`.
- Must not: add a CMS, a database table, or an API route; add a dependency beyond A.7 list;
  put UI in this story; use `any`.
- `src/domain/content/types.ts` is the single source of truth; `schemas.ts` must satisfy
  `z.infer` compatibility with it (a compile-time assertion is required).
- No network access in the loader.

### 8. Out of scope
- Rendering MDX (SDL-004), challenge pages (SDL-006), scoring (SDL-008).
- Authoring docs and the contributor checklist (SDL-011).
- The remaining 11 modules of content; only the sample ships here.

### 9. How to verify
```bash
pnpm content:validate
pnpm test tests/unit/content-loader.test.ts
# negative check
sed -i '' 's/"points": 20/"points": 19/' content/challenges/url-shortener/challenge.json
pnpm content:validate; echo "exit=$?"   # expect 1 and a "total 99" message
git checkout content/challenges/url-shortener/challenge.json
```

---

## B. AGENT LIST (6 total)

| # | Agent | Role | May write to | Must not |
|---|---|---|---|---|
| 1 | Orchestrator | Coordinates, gates, reports | nothing | write code |
| 2 | Planner | Task split, risk list | nothing | write code |
| 3 | Dev (domain) | `src/domain/content/**`, `scripts/validate-content.ts` | those paths | `content/`, `tests/`, `src/app/` |
| 4 | Dev (content) | `content/**` sample module + challenge | `content/` | `src/`, `tests/` |
| 5 | Tester | Tests + fixtures | `tests/`, `src/domain/content/__fixtures__/` | edit production source |
| 6 | Reviewer | Review | nothing | edit code |

Why split: the schema and the content are independently reviewable, and separating them proves
the schema is not shaped around one example. No UI/UX role — no user-facing surface.

## C. COORDINATION WORKFLOW

```
Orchestrator → Planner → Dev(domain: types+schemas) → Tester (schema tests)
   → Dev(content: sample module+challenge) → Dev(domain: loader+validate+CLI)
   → Tester (loader tests) → Reviewer → Orchestrator A.9
```
Rules: schema is frozen before content is written; if content reveals a schema gap, the Dev
returns `BLOCKED` and the Orchestrator decides, not the content Dev. Max 3 rounds.

## D. CODE STANDARDS

- `src/domain` is pure: only `load.ts` may touch `node:fs`; no React, no `next/*`.
- Functions ≤ 40 lines; files ≤ 300 lines.
- Errors: one `ContentValidationError` class carrying `issues: {file, path, message}[]`; never
  throw a bare string.
- Zod schemas use `.strict()` so an unknown field is an error, not silently ignored.
- Naming: kebab-case files, camelCase functions, PascalCase types.
- Tests: table-driven for the error matrix; fixtures under `__fixtures__/`.
- Commits: `feat(content): ...` per task.
- Must pass: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm content:validate`.

## E. HANDOFF CONTRACT

Use the standard block from AGENTS.md (`Agent / Task / Status / Done / Files changed / Evidence /
Issues / Suggested next step`). Evidence for this story must include the real output of
`pnpm content:validate` and the failing-then-passing test run.

## F. SYSTEM PROMPTS

**Orchestrator**
```
You are the Orchestrator for SDL-002. You coordinate; you never write code.
Order: Planner → Dev(domain: types + schemas) → Tester (schema tests) → Dev(content) →
Dev(domain: loader + validation + CLI) → Tester (loader tests) → Reviewer.
Freeze src/domain/content/types.ts after the first review; later changes require a human decision.
Blocker: schema changed by the content Dev, `any` in domain code, loader caching not proven,
content:validate exiting 0 on invalid content.
Max 3 rounds. Report per A.6 with the real `pnpm content:validate` output.
```

**Planner**
```
You are the Planner for SDL-002. Read only; never write files.
Produce tasks in dependency order and name, for each: goal, files, criteria touched, agent.
Risks: schema shaped around one challenge; MDX frontmatter vs JSON split; caching hiding test
isolation; error collection losing file paths.
Check that no task needs UI or a database. Return the Handoff block with the task list.
```

**Dev (domain)**
```
You are the domain Dev for SDL-002. You write only in src/domain/content/** and
scripts/validate-content.ts.
Implement types.ts, schemas.ts, load.ts, validate.ts exactly as A.4 specifies. Add a compile-time
assertion that the zod schemas match the interfaces. Collect all validation issues; throw
ContentValidationError. Cache the parsed curriculum behind a module-level promise with
resetCurriculumCache().
Do not touch content/ or tests/. Do not add dependencies. No any, no console.log.
Run lint, typecheck, test and paste real output.
```

**Dev (content)**
```
You are the content Dev for SDL-002. You write only in content/.
Author module 01-foundations (2 lessons, real system-design content, 4–8 min reads) and challenge
url-shortener (requirements, numeric targets, constraints, brief.mdx, rubric of 6 checks totalling
100 points using only the check kinds in A.4).
Match the schema exactly; do not add fields. If the schema cannot express a needed check, return
BLOCKED with the check you need. Run pnpm content:validate and paste the output.
```

**Tester**
```
You are the Tester for SDL-002. You write only in tests/ and src/domain/content/__fixtures__/.
Cover the full A.6 matrix: valid load, missing field, bad competency, points ≠ 100, duplicate id,
unknown module reference, sort order, single filesystem read across two loads, error aggregation.
No skipped tests, no loosened assertions, no mocking away the real loader.
Report real output including failures.
```

**Reviewer**
```
You are the Reviewer for SDL-002. Read only.
Check A.6, A.7, D, A.8, and write permissions. Blocker: schema divergence from A.4, missing
compile-time assertion, a validation error that loses its file path, content edited to make a
test pass, any UI or DB code.
Major: missing test case, function over 40 lines, bare string throw.
Findings need file/line, rule, fix. Return DONE or NEEDS_REVISION.
```

## G. FINAL OUTPUT

Status, A.6 table with evidence, file list, the `content:validate` output on valid and invalid
content, and two points for a human: whether the six rubric check kinds cover the 12 planned
challenges, and whether lesson length targets (≤ 8 min) are realistic for the content author.
