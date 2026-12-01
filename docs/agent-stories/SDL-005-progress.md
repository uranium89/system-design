# SDL-005 Track lesson progress and streak

> **Assumptions:** progress is per user per lesson and idempotent. Streak is computed in UTC for
> v1; a timezone field is deliberately not added (documented as a known limitation). Mastery
> scoring is SDL-010, not this story.
> **Phase:** 1 · **Milestone:** M1 · **Depends on:** SDL-003, SDL-004

## A. STORY

### 1. Goal
As a learner, I want lessons to remember that I finished them and to see my streak, so that I
know where I stopped and have a reason to come back.

### 2. Background
Reading works after SDL-004 but nothing persists. Without completion state, the product is a
static site and the mastery dashboard has no input. This story adds the smallest durable signal
(lesson completed) plus one motivating metric (streak), and keeps both server-authoritative so
they survive a device change.

### 3. Technical context
- Drizzle + Postgres; Next.js server actions; `requireUser()` from SDL-003.
- Target tree:

```
src/db/schema.ts                     # + lesson_progress
src/db/migrations/0002_progress.sql
src/db/repositories/progress.ts      # listCompletedLessonIds, setLessonCompleted, completionDates
src/domain/progress/streak.ts        # pure computeStreak
src/domain/progress/module-progress.ts  # pure summarizeModuleProgress
src/app/learn/actions.ts             # server actions
src/components/progress/complete-button.tsx
src/components/progress/progress-bar.tsx
src/components/progress/streak-badge.tsx
docs/design/progress.md
tests/unit/streak.test.ts
tests/unit/module-progress.test.ts
tests/e2e/progress.spec.ts
```

### 4. API / interface contract
```ts
// src/domain/progress/streak.ts
export interface StreakResult { current: number; longest: number }
/** dates: ISO date strings "YYYY-MM-DD", unique, unsorted. today: "YYYY-MM-DD". */
export function computeStreak(dates: readonly string[], today: string): StreakResult;

// src/domain/progress/module-progress.ts
export interface ModuleProgress {
  total: number;
  completed: number;
  percent: number;      // 0..100, integer, floor
  isComplete: boolean;  // completed === total && total > 0
}
export function summarizeModuleProgress(
  lessonIds: readonly string[],
  completedIds: ReadonlySet<string>,
): ModuleProgress;

// src/db/repositories/progress.ts
export async function listCompletedLessonIds(userId: string): Promise<Set<string>>;
export async function setLessonCompleted(userId: string, lessonId: string, completed: boolean): Promise<void>;
export async function listCompletionDates(userId: string, limit: number): Promise<string[]>;

// server actions (src/app/learn/actions.ts)
export async function toggleLessonComplete(input: { lessonId: string; completed: boolean }):
  Promise<{ ok: true } | { ok: false; error: string }>;
```
Table: `lesson_progress(user_id uuid fk cascade, lesson_id text, completed_at timestamptz, pk(user_id, lesson_id))`.

### 5. Requirements
1. The lesson page shows a "Mark as complete" / "Completed" toggle for signed-in users and a
   "Sign in to track progress" link for anonymous users.
2. Marking complete is idempotent: repeating it does not change `completed_at`; unmarking deletes
   the row.
3. The module page shows a progress bar with `completed / total` and the percentage; the module
   card on `/learn` shows the same summary.
4. The header shows a streak badge for signed-in users with ≥ 1 completion; it reads
   `N day streak`.
5. `computeStreak` counts consecutive UTC dates ending today or yesterday (a streak is not
   broken until a full day is missed); `longest` is the longest run in the list.
6. All progress writes require a session; an unauthenticated action returns `{ ok: false, error: "unauthenticated" }` and writes nothing.
7. `lessonId` must exist in the curriculum; an unknown id is rejected server-side without a DB write.
8. Optimistic UI: the toggle flips immediately and reverts with a visible error if the action fails.

### 6. Acceptance criteria
- [ ] Completing a lesson, reloading, and opening on a second browser shows it completed.
- [ ] Calling the action twice produces one row and an unchanged `completed_at`.
- [ ] Unmarking removes the row and the module percentage drops.
- [ ] `computeStreak(["2026-01-01"], "2026-01-01")` → `{current:1, longest:1}`.
- [ ] `computeStreak(["2026-01-01","2026-01-02"], "2026-01-03")` → `{current:2, longest:2}` (yesterday still counts).
- [ ] `computeStreak(["2026-01-01","2026-01-02"], "2026-01-04")` → `{current:0, longest:2}`.
- [ ] `computeStreak([], "2026-01-04")` → `{current:0, longest:0}`.
- [ ] `computeStreak(["2026-01-03","2026-01-01","2026-01-02","2026-01-02"], "2026-01-03")` → `{current:3, longest:3}` (duplicates ignored).
- [ ] `summarizeModuleProgress(["a","b"], new Set())` → `{total:2, completed:0, percent:0, isComplete:false}`.
- [ ] `summarizeModuleProgress(["a","b"], new Set(["a","b"]))` → percent 100, `isComplete: true`.
- [ ] `summarizeModuleProgress([], new Set())` → `{total:0, completed:0, percent:0, isComplete:false}`.
- [ ] Anonymous toggle attempt writes nothing and shows the sign-in link.
- [ ] `toggleLessonComplete({ lessonId: "not-real" })` returns `{ ok: false }` and inserts nothing.
- [ ] e2e covers: complete → reload → still complete; unmark → percentage drops; anonymous sees sign-in link.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass.

### 7. Constraints
- May use: Drizzle, zod, existing UI primitives.
- Must not: add a streak table (compute from `lesson_progress`), add a timezone field, use
  `localStorage` as the source of truth, add a queue/cron, or write to `src/domain/content/`.
- `src/domain/progress/**` must not import `src/db`, React, or `next/*`.
- No optimistic update without a revert path on error.

### 8. Out of scope
- Challenge attempts, mastery, readiness (SDL-006, SDL-010).
- Notifications, reminders, email digests.
- Per-user timezone handling (documented limitation).
- Bookmarks, notes, or highlights.

### 9. How to verify
```bash
pnpm db:migrate
pnpm test tests/unit/streak.test.ts tests/unit/module-progress.test.ts
pnpm test:e2e -- progress
# idempotency
psql "$DATABASE_URL" -c "select count(*) from lesson_progress where user_id='<id>';"
```

---

## B. AGENT LIST (6 total)

| # | Agent | Role | May write to | Must not |
|---|---|---|---|---|
| 1 | Orchestrator | Coordinates, gates | nothing | write code |
| 2 | Planner | Task split | nothing | write code |
| 3 | Dev (data) | `src/db/**` | `src/db/` | `src/app/`, `src/domain/`, tests |
| 4 | Dev (domain + web) | `src/domain/progress/**`, `src/app/**`, `src/components/**` | those paths | `src/db/`, `tests/` |
| 5 | Tester | Tests | `tests/` | source |
| 6 | Reviewer | Review | nothing | edit code |

No UI/UX agent: the change is a toggle, a progress bar, and a badge, all from existing primitives.
The Reviewer covers visual consistency against `docs/design/learn.md`.

## C. COORDINATION WORKFLOW

```
Orchestrator → Planner → Dev(data: table + repository) → Tester (repository idempotency)
   → Dev(domain: streak + module progress) → Tester (pure functions)
   → Dev(web: actions + UI) → Tester (e2e) → Reviewer → Orchestrator A.9
```
Domain functions must be green before the UI wires them. Max 3 rounds.

## D. CODE STANDARDS

- Pure functions take all inputs as parameters (no `Date.now()` inside `computeStreak`).
- Dates are `YYYY-MM-DD` strings at the domain boundary; no `Date` objects in the domain API.
- Server actions validate with zod and re-check the session server-side.
- Optimistic UI must have an explicit revert branch, tested.
- Repository functions never throw raw driver errors to the action layer; map to a result type.
- Files ≤ 300 lines; no `any`.
- Must pass: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

## E. HANDOFF CONTRACT

Standard block. Evidence: unit test output for the streak table, the e2e run, and the row count
after a double toggle.

## F. SYSTEM PROMPTS

**Orchestrator**
```
You are the Orchestrator for SDL-005. You coordinate; you never write code.
Order: Planner → Dev(data) → Tester(repository) → Dev(domain) → Tester(domain) → Dev(web) →
Tester(e2e) → Reviewer.
Blocker: non-idempotent completion, a write without a session check, `Date` objects leaking into
the domain API, optimistic UI without revert, a streak table added.
Max 3 rounds. Report per A.6 with real evidence.
```

**Planner**
```
You are the Planner for SDL-005. Read only.
Tasks: migration + repository; streak function; module progress function; server actions; lesson
toggle; module progress bars; streak badge; e2e.
Risks: UTC vs local date boundaries, idempotency under double submit, optimistic revert races,
N+1 queries when rendering module cards.
Return tasks and the Handoff block.
```

**Dev (data)**
```
You are the data Dev for SDL-005. You write only in src/db/.
Add lesson_progress with the composite primary key. Implement the repository functions in A.4.
setLessonCompleted(true) must use ON CONFLICT DO NOTHING so completed_at is unchanged on repeat.
listCompletionDates returns distinct UTC dates, newest first, limited.
Do not touch app, domain, or tests. Paste migration and query output.
```

**Dev (domain + web)**
```
You are the Dev for SDL-005. You write src/domain/progress/** and the web files.
Implement computeStreak and summarizeModuleProgress exactly as A.4 and A.6 describe, with no
hidden clock. Then wire server actions and UI per A.5.
Every action re-checks the session and validates lessonId against the curriculum.
Do not write SQL; call the repository. If it is missing something, return BLOCKED.
Run lint, typecheck, test, build and paste real output.
```

**Tester**
```
You are the Tester for SDL-005. Write only in tests/.
Cover every A.6 case, including all five streak examples, empty module, double toggle, anonymous
write attempt, unknown lesson id, and optimistic revert on a forced failure.
No skipped tests. Report real output including failures.
```

**Reviewer**
```
You are the Reviewer for SDL-005. Read only.
Check A.6, A.7, D, A.8, write permissions, and visual consistency with docs/design/learn.md.
Blocker: non-idempotent write, missing session check, domain importing db/React, streak stored in
a table, optimistic update without revert.
Return DONE or NEEDS_REVISION with file/line findings.
```

## G. FINAL OUTPUT

Status, A.6 table with evidence, changed files, the streak edge-case results, and two points for a
human: whether UTC streak is acceptable for launch, and whether a streak is the right motivator
versus "lessons completed this week".
