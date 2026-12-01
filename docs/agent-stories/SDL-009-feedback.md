# SDL-009 Submit a design and show the feedback report

> **Assumptions:** a submitted attempt is immutable; "try again" creates a new draft. Scores are
> stored per attempt so history is preserved and re-scoring is possible.
> **Phase:** 2 · **Milestone:** M2 · **Depends on:** SDL-005, SDL-007, SDL-008

## A. STORY

### 1. Goal
As a learner, I want to submit my design and see a score with a reason for every check, so that my
next attempt is a deliberate improvement rather than a guess.

### 2. Background
The canvas saves a graph (SDL-007) and the engine scores a graph (SDL-008), but nothing connects
them to a user action. This story closes the practice loop: submit → score → read → retry. It is
the only story that touches all three layers, so integration is its main risk.

### 3. Technical context
- Drizzle transaction, Next.js server action, React server components for the report.
- Target tree:

```
src/db/schema.ts                     # + attempt_scores
src/db/migrations/0004_scores.sql
src/db/repositories/scores.ts
src/app/challenges/actions.ts        # + submitAttempt, startRetry
src/app/challenges/[challengeId]/attempts/[attemptId]/page.tsx
src/components/feedback/score-summary.tsx
src/components/feedback/check-list.tsx
src/components/feedback/retry-panel.tsx
docs/design/feedback.md
tests/unit/submit.test.ts
tests/e2e/feedback.spec.ts
```

### 4. API / interface contract
```ts
// src/db/repositories/scores.ts
export interface StoredScore {
  attemptId: string;
  total: number;
  maxTotal: number;
  rubricVersion: string;
  checks: CheckResult[];      // from SDL-008
  createdAt: string;
}
export async function insertScore(input: StoredScore): Promise<StoredScore>;  // idempotent on attempt_id
export async function getScoreForAttempt(attemptId: string): Promise<StoredScore | null>;
export async function listScoresForUser(userId: string, limit: number): Promise<StoredScore[]>;

// server actions
export async function submitAttempt(input: { attemptId: string }):
  Promise<{ ok: true; scoreTotal: number } |
          { ok: false; error: "unauthenticated" | "forbidden" | "not_found" |
                              "empty_design" | "conflict" | "invalid" }>;
export async function startRetry(input: { attemptId: string }):
  Promise<{ ok: true; attemptId: string } | { ok: false; error: string }>;
```
Table: `attempt_scores(attempt_id uuid pk fk attempts cascade, total int not null check (total between 0 and 100),
max_total int not null default 100, rubric_version text not null, checks jsonb not null, created_at timestamptz)`.
Submission is one transaction: insert score → set `attempts.status = 'scored'` and `submitted_at`.
The attempt is never re-scored in place; `startRetry` creates a new draft attempt.

### 5. Requirements
1. The canvas has a "Submit design" button that is disabled while saving and shows a confirm step
   ("You can't edit this attempt after submitting").
2. Submitting an attempt with zero nodes returns `empty_design` and an inline message; nothing is written.
3. Submitting an attempt not in `draft` returns `conflict`; the UI then links to the existing report.
4. Submitting runs `evaluateDesign` with the attempt's stored `rubric_version`; if that version no
   longer exists in content, submission fails with `invalid` and a message naming the version.
5. The report page shows: total score and max, a band label (see A.6), every check with pass/fail,
   points, description, and rationale, and a "Try again" button.
6. "Try again" creates a new draft attempt for the same challenge and navigates to the canvas.
7. A submitted attempt's canvas route is read-only and shows a banner linking to the report.
8. Double submission (two concurrent calls) produces exactly one `attempt_scores` row and one
   `scored` status.
9. The report page is only reachable by its owner; another user's attempt id returns 404.
10. Attempt history for a challenge lists submitted attempts with totals and dates, newest first.

### 6. Acceptance criteria
- [ ] Submitting a 6-check design that passes all checks shows `100 / 100` and 6 passing rows.
- [ ] Submitting an empty graph returns `empty_design`, shows a message, and writes no `attempt_scores` row.
- [ ] Submitting an already-submitted attempt returns `conflict` and the UI links to the report.
- [ ] Two concurrent `submitAttempt` calls on the same attempt create exactly one score row and one `scored` status (proven by a count query in the test).
- [ ] A rubric whose version is missing from content returns `invalid` naming the version, and writes nothing.
- [ ] Band labels map exactly: 0–39 `Foundation`, 40–69 `Practicing`, 70–84 `Interview ready`, 85–100 `Strong`.
- [ ] Each check row shows its rationale text from the stored `checks` JSON, not a re-render of the rubric.
- [ ] "Try again" creates a new draft and the old attempt stays `scored` and read-only.
- [ ] Opening `/challenges/url-shortener/attempts/<other-user-id>` returns 404.
- [ ] After submit, `/challenges/url-shortener/design` for that attempt shows the read-only banner and no editable palette.
- [ ] e2e: draw 3 nodes → submit → report with a real score → try again → new empty canvas.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass.

### 7. Constraints
- May use: Drizzle transactions, zod, existing components, SDL-008's `evaluateDesign`.
- Must not: re-score a submitted attempt in place, store a computed score on the client, edit the
  rubric at submission time, add a queue or background job, send email, or add a leaderboard.
- Scoring must run server-side only; `src/domain/scoring` must never be imported into a client
  component.
- `attempt_scores` is append-only; no update or delete path in the repository.

### 8. Out of scope
- Mastery and dashboard (SDL-010), sharing (SDL-012), comments, AI hints.
- Time limits, proctoring, certificates.
- Rubric migration/re-scoring of historical attempts.

### 9. How to verify
```bash
pnpm db:migrate
pnpm test tests/unit/submit.test.ts
pnpm test:e2e -- feedback
psql "$DATABASE_URL" -c "select count(*) from attempt_scores where attempt_id='<id>';"  # 1 after double submit
```

---

## B. AGENT LIST (7 total)

| # | Agent | Role | May write to | Must not |
|---|---|---|---|---|
| 1 | Orchestrator | Coordinates, gates | nothing | write code |
| 2 | Planner | Task split | nothing | write code |
| 3 | UI/UX | Feedback report spec, design QA | `docs/design/` | source, tests |
| 4 | Dev (data) | `src/db/**` | `src/db/` | app, components, tests |
| 5 | Dev (web) | actions, report page, components | `src/app/`, `src/components/feedback/` | `src/db/`, `src/domain/`, tests |
| 6 | Tester | Tests | `tests/` | source |
| 7 | Reviewer | Review | nothing | edit code |

Why: this is the integration story, so the boundary between persistence and the report is where
bugs will live; separate owners make that boundary reviewable.

## C. COORDINATION WORKFLOW

```
Orchestrator → Planner → UI/UX → accept spec → Dev(data) → Dev(web: submit action)
   → Tester (concurrency + error paths) → Dev(web: report + retry) → Tester (e2e)
   → UI/UX design QA → Reviewer → A.9
```
Submission correctness is verified before the report UI is built. Max 3 rounds.

## D. CODE STANDARDS

- One transaction per submission; no partial writes.
- Errors are a closed union; the UI maps each to a message, never to a raw error string.
- The report renders stored data; it never recomputes a score.
- Concurrency is handled by a database constraint, not by an in-process lock.
- Files ≤ 300 lines; no `any`.
- Must pass: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`.

## E. HANDOFF CONTRACT

Standard block. Evidence: the double-submit row count, the error-path results, the e2e run, and a
screenshot of the report page at 360 and 1280 px.

## F. SYSTEM PROMPTS

**Orchestrator**
```
You are the Orchestrator for SDL-009. You coordinate; you never write code.
Order: Planner → UI/UX → accept spec → Dev(data) → Dev(web: submit) → Tester(concurrency) →
Dev(web: report + retry) → Tester(e2e) → UI/UX design QA → Reviewer.
Blocker: a double submit creating two scores, a score recomputed in the browser, an editable
submitted attempt, a report leaking another user's data.
Max 3 rounds. Report per A.6 with real evidence.
```

**Planner**
```
You are the Planner for SDL-009. Read only.
Tasks: scores table; repository; submit action with transaction; read-only canvas state; report
page; check list; retry action; attempt history; e2e.
Risks: transaction + unique constraint interaction, rubric version drift, status race on double
click, read-only enforcement on the canvas route, error message mapping.
Return tasks and the Handoff block.
```

**UI/UX**
```
You are the UI/UX designer for SDL-009. Write only docs/design/feedback.md.
Specify: the report layout (score, band, check list with pass/fail that does not rely on colour
alone), a failing-check emphasis, the "Try again" panel, the read-only canvas banner, the attempt
history list, and the empty/error states. Cover 360/768/1280 px and the keyboard path.
Map decisions to A.6. Run design QA after implementation.
```

**Dev (data)**
```
You are the data Dev for SDL-009. You write only src/db/**.
Add attempt_scores with the check constraints and the unique attempt_id. Implement insertScore
idempotently (ON CONFLICT DO NOTHING then read), getScoreForAttempt, listScoresForUser. Append-only:
no update or delete. Provide a transactional submit function that inserts the score and flips the
attempt status together, returning a typed result.
Do not touch app, components, or tests. Paste migration and query output.
```

**Dev (web)**
```
You are the web Dev for SDL-009. You write src/app/** and src/components/feedback/**.
Implement A.5. Call evaluateDesign on the server only. Map the closed error union to messages.
Render stored checks; never recompute. Enforce read-only for scored attempts in both UI and the
saveGraph path (return conflict).
Do not touch src/db/** or src/domain/**. Run lint, typecheck, test, e2e, build and paste output.
```

**Tester**
```
You are the Tester for SDL-009. Write only in tests/.
Cover every A.6 criterion: 100/100 design, empty design, conflict, concurrent submit (one row),
missing rubric version, band boundaries at 39/40/69/70/84/85, rationale rendering, retry creates a
new draft, other user's attempt 404, read-only canvas.
No skipped tests. Report real output including failures.
```

**Reviewer**
```
You are the Reviewer for SDL-009. Read only.
Check A.6, A.7, D, A.8, write permissions, design QA.
Blocker: double score, client-side scoring, editable submitted attempt, score recomputation in the
report, data leak across users.
Return DONE or NEEDS_REVISION with file/line findings.
```

## G. FINAL OUTPUT

Status, A.6 table with evidence, changed files, screenshots, and three points for a human: whether
all-or-nothing scoring is motivating, whether the band labels overstate readiness, and whether
"try again" should pre-fill the previous graph.
