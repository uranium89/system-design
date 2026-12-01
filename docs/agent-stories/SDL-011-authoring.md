# SDL-011 Add the content authoring and review pipeline

> **Assumptions:** content stays in the repo (ADR-005); contributors are engineers who will accept
> a CLI and a PR template. No CMS in v1.
> **Phase:** 3 · **Milestone:** M3 · **Depends on:** SDL-002, SDL-008

## A. STORY

### 1. Goal
As a content contributor, I want a scaffold command, a validator, and a review checklist, so that
I can add a lesson or challenge in one PR and CI catches every broken rubric before a learner sees it.

### 2. Background
Twelve challenges ship hand-written. Growth depends on cheap, safe content production: a bad rubric
is worse than no rubric, because it teaches the wrong design. The pipeline makes rubric quality a
reviewable artifact rather than a private judgment.

### 3. Technical context
- Node scripts, `zod` schemas from SDL-002, GitHub Actions, PR template.
- Target tree:

```
scripts/new-content.ts               # pnpm content:new
scripts/validate-content.ts          # exists (SDL-002), extended with a summary table
docs/authoring/how-to-write-a-challenge.md
docs/authoring/rubric-checklist.md
.github/pull_request_template.md
.github/workflows/content.yml        # runs content:validate + rubric lint on content/** changes
tests/unit/new-content.test.ts
```

### 4. API / interface contract
```ts
// scripts/new-content.ts  (run as: pnpm content:new <module|challenge> <slug>)
// Creates content/modules/<slug>/module.json + lessons/ or content/challenges/<slug>/challenge.json + brief.mdx
// Exit 0 with a printed list of created paths; exit 1 with a message when the slug exists or is invalid.
export function scaffold(kind: "module" | "challenge", slug: string, rootDir: string):
  Promise<{ created: string[] }>;
// slug: /^[a-z0-9]+(-[a-z0-9]+)*$/, length 2..40

// scripts/rubric-lint.ts (called by content:validate)
export function lintRubric(challenge: Challenge): { errors: string[]; warnings: string[] };
// errors: points total != 100, duplicate check ids, check kind unknown, a rubric with fewer than 3 checks
// warnings: two checks with the same (kind, nodeKind) pair, a challenge with no `forbids-node` check,
//           a rationale-less description shorter than 10 characters
```

### 5. Requirements
1. `pnpm content:new challenge <slug>` creates a valid skeleton that passes `pnpm content:validate`
   with no edits, including 3 checks totalling 100 points.
2. `pnpm content:new module <slug>` creates a module with one placeholder lesson and appends it in
   the right `order` (max existing + 1).
3. Re-running with an existing slug exits 1 and changes nothing.
4. `content:validate` prints a summary table: module count, lesson count, challenge count, and per
   challenge the rubric total and check count; it fails on any error from `lintRubric`.
5. `.github/workflows/content.yml` runs `pnpm content:validate` on any PR touching `content/**` and
   fails the check on error; warnings are printed but do not fail.
6. `docs/authoring/how-to-write-a-challenge.md` covers: the 6 check kinds with an example graph each,
   how to pick numeric targets, how to write a rationale-friendly description, and a worked
   example derived from the url-shortener challenge.
7. `docs/authoring/rubric-checklist.md` is a reviewer checklist: every check maps to a design
   decision a learner can make; no check is satisfied by accident; the 100 points are distributed
   so that the core competency is worth ≥ 40; two reviewers required.
8. The PR template asks for: story/issue link, screenshots for UI changes, the `content:validate`
   output, and a rubric review confirmation.

### 6. Acceptance criteria
- [ ] `pnpm content:new challenge my-test` creates 2 files and `pnpm content:validate` exits 0.
- [ ] `pnpm content:new challenge my-test` again exits 1, prints `already exists`, and writes nothing.
- [ ] `pnpm content:new challenge "Bad Slug!"` exits 1 with the slug rule in the message.
- [ ] `pnpm content:new module 13-new-topic` sets `order` to `max + 1`.
- [ ] A challenge with rubric total 90 fails validation with the challenge id and the total.
- [ ] A rubric with 2 checks fails with `at least 3 checks`.
- [ ] A rubric with duplicate check ids fails naming the duplicate id.
- [ ] Warnings (e.g. no `forbids-node` check) print but exit 0.
- [ ] The summary table prints correct counts for the committed content.
- [ ] CI workflow triggers only on `content/**` and `scripts/**` changes and fails on an invalid rubric (proven by a test commit in the PR description, not on `main`).
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` pass.

### 7. Constraints
- May use: `node:fs/promises`, `zod`, `tsx` (already present), GitHub Actions.
- Must not: add a CMS, add an admin UI, change the content schema (SDL-002 owns it), change any
  rubric already shipped, or add a dependency.
- Scripts must be idempotent and must never overwrite an existing file.
- The scaffolded challenge must use only the six check kinds.

### 8. Out of scope
- An in-app authoring UI, draft/published states, content versioning beyond git.
- Auto-generated lesson prose, translation, or media uploads.
- Analytics on content performance.

### 9. How to verify
```bash
pnpm content:new challenge demo-check && pnpm content:validate
pnpm content:new challenge demo-check; echo "exit=$?"   # 1
pnpm content:validate
git checkout content/ && rm -rf content/challenges/demo-check
```

---

## B. AGENT LIST (6 total)

| # | Agent | Role | May write to | Must not |
|---|---|---|---|---|
| 1 | Orchestrator | Coordinates, gates | nothing | write code |
| 2 | Planner | Task split | nothing | write code |
| 3 | Dev (tooling) | `scripts/`, `.github/`, PR template | those paths | `content/`, `src/` |
| 4 | Dev (docs + sample) | `docs/authoring/` | `docs/authoring/` | `scripts/`, `src/` |
| 5 | Tester | Tests | `tests/` | source |
| 6 | Reviewer | Review | nothing | edit code |

No UI/UX: developer-facing docs only.

## C. COORDINATION WORKFLOW

```
Orchestrator → Planner → Dev(tooling: scaffold + rubric lint) → Tester (CLI behaviours)
   → Dev(docs: how-to + checklist) → Reviewer → A.9
```
Docs must be written against the shipped CLI, not the plan. Max 3 rounds.

## D. CODE STANDARDS

- Scripts exit non-zero on error and print one actionable line, not a stack trace.
- No file overwrite without an explicit `--force` (not implemented in v1; refuse instead).
- Paths are resolved from the repo root, not `process.cwd()` assumptions.
- Generated JSON is formatted with 2 spaces and a trailing newline.
- Docs examples must be runnable copy-paste.
- Must pass: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm content:validate`.

## E. HANDOFF CONTRACT

Standard block. Evidence: the scaffold run output, the duplicate-slug exit code, the validation
table, and the CI job name.

## F. SYSTEM PROMPTS

**Orchestrator**
```
You are the Orchestrator for SDL-011. You coordinate; you never write code.
Order: Planner → Dev(tooling) → Tester(CLI) → Dev(docs) → Reviewer.
Blocker: a scaffold that produces invalid content, a file overwrite, a schema change, an invalid
rubric that passes validation.
Max 3 rounds. Report per A.6 with real evidence.
```

**Planner**
```
You are the Planner for SDL-011. Read only.
Tasks: scaffold command; rubric lint; summary table; CI workflow; PR template; how-to doc; checklist;
tests.
Risks: slug collisions with existing modules, order computation, CI path filters not triggering,
docs drifting from the CLI, rubric lint being stricter than the schema.
Return tasks and the Handoff block.
```

**Dev (tooling)**
```
You are the tooling Dev for SDL-011. You write scripts/, .github/, and the PR template.
Implement A.4 and A.5. Never overwrite an existing file. Reuse the SDL-002 schemas; do not redefine
them. Print a summary table for content:validate.
Do not touch content/, docs/authoring/, or src/. Run the CLI on a scratch slug, then remove it, and
paste the output.
```

**Dev (docs + sample)**
```
You are the docs Dev for SDL-011. You write only docs/authoring/.
Write the challenge how-to with one worked example per check kind, using the real schema and the
real CLI. Write the reviewer checklist with pass/fail criteria, not advice.
Every command in the docs must be one you ran. Paste the run output in the Handoff.
```

**Tester**
```
You are the Tester for SDL-011. Write only in tests/.
Cover every A.6 case: scaffold valid, duplicate slug, bad slug, module order, rubric total, fewer
than 3 checks, duplicate ids, warnings non-fatal, summary counts.
Use temp directories; never write into the real content/. Report real output including failures.
```

**Reviewer**
```
You are the Reviewer for SDL-011. Read only.
Check A.6, A.7, D, A.8, write permissions.
Blocker: overwrite possible, invalid content passing validation, schema change, docs command that
does not work.
Return DONE or NEEDS_REVISION with file/line findings.
```

## G. FINAL OUTPUT

Status, A.6 table with evidence, changed files, and two points for a human: whether two reviewers
per rubric is realistic, and whether the warning set (no `forbids-node`) is the right quality bar.
