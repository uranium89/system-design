# SDL-006 Browse challenges and open a challenge brief

> **Assumptions:** a challenge attempt is created here as an empty `draft`; the canvas that fills
> it is SDL-007. The rubric is visible before submission (product rule: no hidden grading).
> **Phase:** 2 · **Milestone:** M2 · **Depends on:** SDL-002, SDL-004

## A. STORY

### 1. Goal
As a learner, I want to pick a challenge and read a brief that states requirements, numeric
targets, constraints, and the rubric, so that I know what a good design must contain before I
start drawing.

### 2. Background
Challenges exist in content after SDL-002 and are not reachable. This story is the entry point to
the practice loop: catalog → brief → attempt. Showing the rubric up front is a deliberate product
decision: the score must be predictable, or the feedback loop feels arbitrary.

### 3. Technical context
- Next.js App Router, Drizzle, `requireUser()` for attempt creation only.
- Target tree:

```
src/db/schema.ts                       # + attempts
src/db/migrations/0003_attempts.sql
src/db/repositories/attempts.ts
src/app/challenges/page.tsx
src/app/challenges/[challengeId]/page.tsx
src/app/challenges/actions.ts          # startAttempt
src/components/challenges/challenge-card.tsx
src/components/challenges/rubric-preview.tsx
src/components/challenges/target-list.tsx
docs/design/challenges.md
tests/unit/attempts.test.ts
tests/e2e/challenges.spec.ts
```

### 4. API / interface contract
```ts
// src/db/repositories/attempts.ts
export interface AttemptRow {
  id: string;                 // uuid
  userId: string;
  challengeId: string;
  rubricVersion: string;      // copied from the challenge at creation
  status: "draft" | "submitted" | "scored";
  graph: unknown;             // jsonb, empty object until SDL-007
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
}
export async function findDraftAttempt(userId: string, challengeId: string): Promise<AttemptRow | null>;
export async function createDraftAttempt(input: {
  userId: string; challengeId: string; rubricVersion: string;
}): Promise<AttemptRow>;
export async function listAttemptsForUser(userId: string): Promise<AttemptRow[]>;

// server action
export async function startAttempt(input: { challengeId: string }):
  Promise<{ ok: true; attemptId: string } | { ok: false; error: string }>;
```
Table: `attempts(id uuid pk default gen_random_uuid(), user_id uuid fk cascade, challenge_id text,
rubric_version text not null, status text not null default 'draft', graph jsonb not null default '{}',
created_at, updated_at, submitted_at timestamptz)` with a **partial unique index** on
`(user_id, challenge_id)` where `status = 'draft'` so one user has at most one open draft per
challenge.

### 5. Requirements
1. `/challenges` lists every challenge as a card: title, difficulty, estimated minutes,
   competency tags, attempt state (`Not started` / `In progress` / `Best score N`).
2. Filters: difficulty (all/intro/core/advanced) and competency (multi-select); filters are URL
   search params so the state is shareable and back-button safe.
3. `/challenges/[challengeId]` shows: title, difficulty, minutes, the brief MDX, a requirements
   list, a targets table, a constraints list, and the rubric with every check's points and
   description, plus the total (must display 100).
4. "Start" creates a draft attempt (signed in) or redirects to `/signin?callbackUrl=...` (signed
   out). Starting again while a draft exists returns the same attempt id.
5. The attempt state on the catalog is derived from the user's attempts; anonymous users see no
   attempt state.
6. An unknown challenge id returns 404; a challenge with a rubric total other than 100 is a
   content error and returns 500 with a generic message (never renders a wrong total).
7. `/challenges` shows an empty state when filters match nothing, with a "Clear filters" action.

### 6. Acceptance criteria
- [ ] `/challenges` renders one card for the sample challenge with difficulty, minutes, and competency tags.
- [ ] `?difficulty=advanced` hides the sample (`core`) challenge and shows the empty state with a working "Clear filters" link.
- [ ] `?competency=storage` shows the sample; `?competency=caching` hides it.
- [ ] `/challenges/url-shortener` shows 4 requirements, 3 targets, 3 constraints, and 6 rubric checks whose displayed points sum to 100.
- [ ] Clicking "Start" while signed out redirects to `/signin?callbackUrl=%2Fchallenges%2Furl-shortener`.
- [ ] Clicking "Start" twice signed in returns the same `attemptId` (no second draft row).
- [ ] Two concurrent `startAttempt` calls produce exactly one draft (proven by the partial unique index and an `ON CONFLICT` path).
- [ ] After an attempt exists, the catalog card shows `In progress` and the brief page shows "Continue".
- [ ] `/challenges/nope` returns 404.
- [ ] e2e covers: catalog, filters, brief, signed-out start redirect, signed-in start → Continue.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass.

### 7. Constraints
- May use: Drizzle, zod, existing primitives, `next-mdx-remote`.
- Must not: build the canvas (SDL-007), run scoring (SDL-008), add a `scores` column (SDL-009),
  duplicate the challenge content into the database, or edit `content/`.
- Rubric points are read from content, never recomputed in the UI.
- `graph` must stay `{}` in this story; no partial canvas writes.

### 8. Out of scope
- The editor, autosave, submission, scoring, feedback (SDL-007 to SDL-009).
- Search by text, sorting controls, challenge recommendations.
- Attempt history list beyond the latest state on the card.

### 9. How to verify
```bash
pnpm db:migrate
pnpm test tests/unit/attempts.test.ts
pnpm test:e2e -- challenges
curl -s "localhost:3000/challenges?difficulty=advanced" | grep -c "Clear filters"
```

---

## B. AGENT LIST (6 total)

| # | Agent | Role | May write to | Must not |
|---|---|---|---|---|
| 1 | Orchestrator | Coordinates, gates | nothing | write code |
| 2 | Planner | Task split | nothing | write code |
| 3 | UI/UX | Catalog + brief spec, design QA | `docs/design/` | source, tests |
| 4 | Dev (data + web) | `src/db/**`, `src/app/challenges/**`, `src/components/challenges/**` | those paths | `content/`, `src/domain/`, tests |
| 5 | Tester | Tests | `tests/` | source |
| 6 | Reviewer | Review | nothing | edit code |

Why one Dev: the data shape and the two pages are one coherent slice; splitting them would add a
handoff for ~2 files of schema.

## C. COORDINATION WORKFLOW

```
Orchestrator → Planner → UI/UX → accept spec → Dev(data: attempts + repository)
   → Dev(web: catalog, brief, startAttempt) → Tester → UI/UX design QA → Reviewer → A.9
```
Max 3 rounds. A rubric total ≠ 100 discovered at runtime is a content bug: return `BLOCKED` to the
Orchestrator instead of clamping.

## D. CODE STANDARDS

- Filters are parsed with zod from `searchParams`; unknown values fall back to "all", never throw.
- Never `redirect()` with an unvalidated URL; use the SDL-003 `safeCallbackUrl`.
- Repository returns typed rows; the UI formats, the repository does not.
- Rubric rendering is one component used by the brief and (later) the feedback page.
- Files ≤ 300 lines; no `any`.
- Must pass: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`.

## E. HANDOFF CONTRACT

Standard block. Evidence: the filter curl checks, the double-start row count
(`select count(*) from attempts ...` → 1), and the rubric total shown on the page.

## F. SYSTEM PROMPTS

**Orchestrator**
```
You are the Orchestrator for SDL-006. You coordinate; you never write code.
Order: Planner → UI/UX → accept spec → Dev(data) → Dev(web) → Tester → UI/UX design QA → Reviewer.
Blocker: more than one draft per user+challenge, rubric total not shown as 100, hidden rubric,
canvas or scoring code appearing, content/ edited.
Max 3 rounds. Report per A.6 with real evidence.
```

**Planner**
```
You are the Planner for SDL-006. Read only.
Tasks: attempts table + partial unique index; repository; catalog page + filters; brief page;
rubric preview component; startAttempt action; e2e.
Risks: URL filter state vs back button, partial unique index behaviour on upsert, rubric total
drift between content and UI, signed-out redirect loop.
Return tasks and the Handoff block.
```

**UI/UX**
```
You are the UI/UX designer for SDL-006. Write only docs/design/challenges.md.
Specify: catalog card states (not started, in progress, best score), filter bar (keyboard, focus,
applied-filter chips, empty state), brief page hierarchy, targets table at 360 px, rubric list
with points and total, and the "Start"/"Continue" button states.
Map each decision to an A.6 criterion. Run design QA after implementation.
```

**Dev (data + web)**
```
You are the Dev for SDL-006. You write src/db/**, src/app/challenges/**, src/components/challenges/**.
Create attempts with the partial unique index on open drafts. startAttempt must be idempotent under
concurrency using ON CONFLICT. Read challenges from loadCurriculum(); do not copy them to the DB.
Copy rubric_version at creation. Show the rubric total from content and fail loudly if it is not 100.
Do not touch content/, src/domain/, or tests. Run lint, typecheck, test, e2e, build and paste output.
```

**Tester**
```
You are the Tester for SDL-006. Write only in tests/.
Cover every A.6 criterion, including concurrent start (two promises), signed-out redirect encoding,
filter fallback for an unknown value, empty state, 404, and the rubric total.
No skipped tests. Report real output including failures.
```

**Reviewer**
```
You are the Reviewer for SDL-006. Read only.
Check A.6, A.7, D, A.8, write permissions, design QA.
Blocker: duplicate drafts possible, hidden or mis-summed rubric, canvas/scoring scope creep,
content edited, redirect without safeCallbackUrl.
Return DONE or NEEDS_REVISION with file/line findings.
```

## G. FINAL OUTPUT

Status, A.6 table with evidence, changed files, and two points for a human: whether showing the
full rubric before the attempt reduces the learning value, and whether the sample challenge's
targets are realistic numbers.
