# SDL-010 Show mastery dashboard and readiness

> **Assumptions:** mastery is derived, never stored as a mutable counter. The formula in A.4 is the
> product definition of "mastery" for v1 and must be explainable to a user in one sentence.
> **Phase:** 3 · **Milestone:** M3 · **Depends on:** SDL-005, SDL-009

## A. STORY

### 1. Goal
As a learner, I want a dashboard that shows which competencies are weak and how ready I am, so
that I spend my limited time on the gap that matters instead of re-reading what I know.

### 2. Background
Scores exist per attempt after SDL-009. Alone they are a list. This story turns them into a
decision: what to study next. It is also the retention hook — the reason to come back after a
challenge.

### 3. Technical context
- Pure domain function over attempts + curriculum; dashboard page reads repositories.
- Target tree:

```
src/domain/mastery/types.ts
src/domain/mastery/compute.ts        # computeMastery, computeReadiness
src/db/repositories/mastery.ts       # best score per challenge per competency
src/app/dashboard/page.tsx
src/components/dashboard/competency-bar.tsx
src/components/dashboard/weakest-list.tsx
src/components/dashboard/recent-attempts.tsx
src/components/dashboard/readiness-card.tsx
docs/design/dashboard.md
tests/unit/mastery.test.ts
tests/e2e/dashboard.spec.ts
```

### 4. API / interface contract
```ts
export interface CompetencyMastery {
  competencyId: CompetencyId;
  mastery: number;        // 0..100 integer
  attempted: number;      // challenges attempted that include this competency
  available: number;      // challenges in the curriculum that include it
  bestScore: number | null;
  band: "Foundation" | "Practicing" | "Interview ready" | "Strong";
}
export interface Readiness {
  score: number;          // 0..100 integer
  band: CompetencyMastery["band"];
  weakest: CompetencyId[]; // up to 3, ascending by mastery
}
export interface MasteryInput {
  attempts: { challengeId: string; competencies: CompetencyId[]; total: number }[];
  curriculum: { challengeId: string; competencies: CompetencyId[] }[];
}
export function computeMastery(input: MasteryInput): CompetencyMastery[];   // one entry per competency, in canonical order
export function computeReadiness(rows: CompetencyMastery[]): Readiness;

// formula, fixed
// bestScore(c) = max(total) over attempts whose challenge includes c
// attempted(c) = distinct challenges attempted that include c
// available(c) = distinct challenges in curriculum that include c
// coverage(c) = attempted(c) / available(c)        (0 when available is 0)
// mastery(c) = round(bestScore(c) * (0.5 + 0.5 * coverage(c)))   (0 when bestScore is null)
// readiness = round(mean(mastery over all 9 competencies))
// band(x): x < 40 Foundation | x < 70 Practicing | x < 85 Interview ready | else Strong
```

### 5. Requirements
1. `/dashboard` requires a session; anonymous users are redirected to sign-in with the dashboard
   as callback.
2. The page shows a readiness card (score, band, one-sentence explanation of the formula), a bar
   per competency with mastery, attempted/available, and band, a "weakest 3" list linking to a
   challenge that covers the weakest competency, and the 5 most recent scored attempts.
3. Competency bars show the numeric value next to the bar and use a pattern or label, not colour
   alone.
4. When the user has no scored attempts, the page shows a start state: readiness 0, all
   competencies at `Foundation` with `0 / N challenges`, and a "Start with the foundations"
   button linking to the first challenge.
5. `computeMastery` returns entries for all nine competencies even when no challenge covers one
   (`available: 0`, `mastery: 0`).
6. The page renders in one database round trip for attempts plus one for the curriculum (no N+1);
   assert with a query counter in a test.
7. Numbers on the page come from the domain function, not from ad-hoc arithmetic in JSX.

### 6. Acceptance criteria
- [ ] No attempts: readiness `0`, band `Foundation`, 9 rows, each `mastery: 0`, `attempted: 0`.
- [ ] One challenge, score 80, coverage 1.0 → `mastery: 80`.
- [ ] One challenge, score 80, coverage 0.5 → `mastery: 60`.
- [ ] Two attempts on the same challenge (60 then 90) → `bestScore: 90`, `attempted: 1`.
- [ ] A competency with `available: 0` → `mastery: 0`, `coverage` not dividing by zero.
- [ ] `computeReadiness` returns the mean of the nine rows, and `weakest` is the 3 lowest, ascending.
- [ ] Band boundaries: 39 → `Foundation`, 40 → `Practicing`, 69 → `Practicing`, 70 → `Interview ready`, 84 → `Interview ready`, 85 → `Strong`.
- [ ] Dashboard for a user with attempts shows the same totals as the domain function for the same input (integration test).
- [ ] Dashboard query count is exactly 2 for the attempts + curriculum reads (spy assertion).
- [ ] Anonymous `/dashboard` redirects to `/signin?callbackUrl=%2Fdashboard`.
- [ ] Empty state shows `Start with the foundations` and links to a real challenge.
- [ ] e2e: empty dashboard → submit a challenge → dashboard shows a non-zero readiness.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass.

### 7. Constraints
- May use: existing primitives, Drizzle, zod. No charting library — bars are divs with tokens.
- Must not: store a mastery column, add a materialized view, add a background job, call an LLM,
  or add gamification (badges, XP, leaderboards).
- `src/domain/mastery/**` is pure: no db, no React, no clock.
- Do not change `attempt_scores` or the scoring engine.

### 8. Out of scope
- Recommendations engine, personalised study plans, email digests.
- Public profiles, leaderboards, certificates, shareable readiness cards.
- Per-question analytics or time-on-task.

### 9. How to verify
```bash
pnpm test tests/unit/mastery.test.ts
pnpm test:e2e -- dashboard
# seed two attempts, then compare page numbers to the unit expectation
```

---

## B. AGENT LIST (7 total)

| # | Agent | Role | May write to | Must not |
|---|---|---|---|---|
| 1 | Orchestrator | Coordinates, gates | nothing | write code |
| 2 | Planner | Task split | nothing | write code |
| 3 | UI/UX | Dashboard spec, design QA | `docs/design/` | source, tests |
| 4 | Dev (domain + data) | `src/domain/mastery/**`, `src/db/repositories/mastery.ts` | those paths | `src/app/`, tests |
| 5 | Dev (web) | dashboard route + components | `src/app/dashboard/`, `src/components/dashboard/` | `src/domain/`, `src/db/`, tests |
| 6 | Tester | Tests | `tests/` | source |
| 7 | Reviewer | Review | nothing | edit code |

Why: the formula is the product definition of mastery, so it gets a Dev who owns nothing else and
a Reviewer who checks the page against it. No Security role — no new data exposure beyond the
user's own attempts.

## C. COORDINATION WORKFLOW

```
Orchestrator → Planner → UI/UX → accept spec → Dev(domain + data) → Tester(formula)
   → Dev(web) → Tester(e2e + query count) → UI/UX design QA → Reviewer → A.9
```
The formula must be proven by tests before the page renders it. Max 3 rounds. A UI number that
disagrees with the domain function is a Blocker.

## D. CODE STANDARDS

- One formula, one implementation: the page calls `computeMastery`; no arithmetic in JSX.
- All divisions guard zero denominators.
- Rounding is `Math.round` and documented in a comment next to the formula.
- Empty state is a first-class state, not a fallback string.
- Files ≤ 300 lines; no `any`.
- Must pass: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`.

## E. HANDOFF CONTRACT

Standard block. Evidence: the formula test table, the query-count assertion, the e2e run, and a
screenshot of the empty and populated dashboard at 360 and 1280 px.

## F. SYSTEM PROMPTS

**Orchestrator**
```
You are the Orchestrator for SDL-010. You coordinate; you never write code.
Order: Planner → UI/UX → accept spec → Dev(domain + data) → Tester(formula) → Dev(web) →
Tester(e2e) → UI/UX design QA → Reviewer.
Blocker: a stored mastery column, a number on the page that disagrees with computeMastery,
divide-by-zero, N+1 queries, colour-only bars, a charting library.
Max 3 rounds. Report per A.6 with real evidence.
```

**Planner**
```
You are the Planner for SDL-010. Read only.
Tasks: mastery types + formula; repository query for best score per challenge; readiness; dashboard
route; four components; empty state; tests.
Risks: coverage semantics when a competency has no challenge, attempts counted twice, N+1 in the
recent list, rounding differences between test and UI.
Return tasks and the Handoff block.
```

**UI/UX**
```
You are the UI/UX designer for SDL-010. Write only docs/design/dashboard.md.
Specify: readiness card (score, band, one-line formula explanation), competency rows with numeric
values and non-colour state signals, weakest-3 list, recent attempts table, empty state, loading
and error states, at 360/768/1280 px, plus keyboard order.
Map decisions to A.6. Run design QA after implementation.
```

**Dev (domain + data)**
```
You are the Dev for SDL-010 domain and data. You write src/domain/mastery/** and
src/db/repositories/mastery.ts.
Implement the formula exactly as A.4, with a comment stating it. Guard zero denominators. Return all
nine competencies in canonical order. The repository returns best score per challenge in one query
(grouped), never per-challenge queries.
Do not touch the dashboard route or tests. Run lint, typecheck, test and paste output.
```

**Dev (web)**
```
You are the web Dev for SDL-010. You write src/app/dashboard/** and src/components/dashboard/**.
Render only values from computeMastery/computeReadiness. Build the empty state as a real state.
Keep the page to two data reads. No charting library.
Do not touch src/domain or src/db. Run lint, typecheck, test, e2e, build and paste output.
```

**Tester**
```
You are the Tester for SDL-010. Write only in tests/.
Cover every A.6 case, especially the six band boundaries, coverage 0.5, available 0, duplicate
attempts on one challenge, the 9-row invariant, query count == 2, anonymous redirect, and the e2e
flow from an empty dashboard to a non-zero readiness.
No skipped tests. Report real output including failures.
```

**Reviewer**
```
You are the Reviewer for SDL-010. Read only.
Check A.6, A.7, D, A.8, write permissions, design QA.
Blocker: stored mastery, formula divergence between domain and UI, N+1, colour-only encoding,
scope creep into recommendations or gamification.
Return DONE or NEEDS_REVISION with file/line findings.
```

## G. FINAL OUTPUT

Status, A.6 table with evidence, screenshots, and three points for a human: whether the coverage
multiplier (0.5 + 0.5·coverage) reflects real skill, whether "Interview ready" at 70 is honest, and
whether nine competencies is the right taxonomy to show.
