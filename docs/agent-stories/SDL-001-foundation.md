# SDL-001 Scaffold the app foundation

> **Assumptions:** stack per `docs/architecture/stack-decisions.md` (Next.js 15, TS strict,
> Tailwind v4, Postgres/Drizzle, pnpm). ADR-001/003/009 need Tech Lead confirmation before the
> first commit; if any is rejected, stop and return `BLOCKED`.
> **Phase:** 0 · **Milestone:** M0 · **Depends on:** none

## A. STORY

### 1. Goal
As a contributor to System Design Lab, I want a deployable app skeleton with a working CI and
release pipeline, so that every later story starts from a green build and a known structure.

### 2. Background
The repo contains only a README. Every subsequent story assumes: a folder contract, four
commands (`lint`, `typecheck`, `test`, `build`), a CI check on PRs, and automated releases via
semantic-release. Building them once, in one story, stops eleven later stories from each
inventing their own.

### 3. Technical context
- Next.js 15 App Router, React 19, TypeScript `strict`, Tailwind CSS v4, shadcn/ui.
- `pnpm` with a committed `pnpm-lock.yaml`. Node 22 LTS.
- Target tree after this story:

```
.github/workflows/ci.yml
.github/workflows/release.yml
src/app/layout.tsx
src/app/page.tsx
src/app/globals.css
src/app/api/health/route.ts
src/components/ui/button.tsx
src/components/ui/card.tsx
src/components/layout/app-header.tsx
src/lib/env.ts
src/lib/utils.ts
src/domain/.gitkeep
src/db/.gitkeep
content/.gitkeep
tests/setup.ts
tests/unit/smoke.test.ts
tests/e2e/home.spec.ts
docs/design/tokens.md
.releaserc.json
commitlint.config.mjs
eslint.config.mjs
tsconfig.json
next.config.ts
vitest.config.ts
playwright.config.ts
.env.example
```

- Reference for style: none in-repo yet. Use Next.js App Router conventions; keep files under
  300 lines.

### 4. API / interface contract
```ts
// src/lib/env.ts
export const env: {
  NODE_ENV: "development" | "test" | "production";
  DATABASE_URL?: string;   // required from SDL-003 onward, optional here
  AUTH_SECRET?: string;    // required from SDL-003 onward, optional here
};
// Throws at import time when a required variable is missing in production.

// GET /api/health -> 200 { "status": "ok", "commit": string | "unknown" }
```
No other public surface. Do not add feature code.

### 5. Requirements
1. `pnpm dev` serves `/` with an app shell: header with product name and a link to `/`, main
   landmark, footer.
2. `/api/health` returns `200` with the JSON shape above; `commit` comes from
   `process.env.VERCEL_GIT_COMMIT_SHA` and falls back to `"unknown"`.
3. `src/app/globals.css` defines design tokens as CSS variables: background, foreground,
   surface, border, primary, primary-foreground, muted, destructive, radius, plus a 4-step
   type scale and 3 spacing steps. Documented in `docs/design/tokens.md`.
4. Two UI primitives exist: `Button` (variants `primary`, `secondary`, `ghost`; sizes `sm`,
   `md`) and `Card`. Both use tokens only, no hex colours.
5. CI runs on PRs and on `main`: install, `lint`, `typecheck`, `test`, `build`. All must pass.
6. `release.yml` runs `semantic-release` on `main` only, with `@semantic-release/changelog`,
   `@semantic-release/git`, `@semantic-release/github`, `@semantic-release/npm` disabled.
7. `commitlint` rejects a commit message that is not Conventional Commits, in CI.
8. Playwright runs one smoke test: home loads, header visible, no console error.
9. `.env.example` lists every variable with a comment; no real values.

### 6. Acceptance criteria
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build` exits 0 from a clean clone.
- [ ] `pnpm test` reports ≥ 1 passing test and 0 skipped.
- [ ] `pnpm test:e2e` passes the home smoke test.
- [ ] `GET /api/health` returns `200` and a body with `status: "ok"`.
- [ ] A PR with a commit message `bad message` fails CI at the commitlint step.
- [ ] Merging a `feat:` commit to `main` produces a release tag `1.0.0` (or `0.1.0` if
      `firstRelease` is configured) and a `CHANGELOG.md` entry, with no manual edit.
- [ ] `Button` and `Card` have visible focus rings; the header link is reachable by `Tab` from
      the top of the page.
- [ ] No hex colour outside `globals.css`.
- [ ] `grep -r "console.log" src/` returns nothing.

### 7. Constraints
- May use: Next.js, React, Tailwind, shadcn/ui, `class-variance-authority`, `clsx`,
  `tailwind-merge`, `zod`, `vitest`, `@playwright/test`, `semantic-release` and its plugins.
- Must not: add any other dependency; create feature routes beyond `/` and `/api/health`; add a
  database schema (that is SDL-003); write to `docs/product/**`.
- `src/domain` and `src/db` must contain no code yet, only `.gitkeep`.

### 8. Out of scope
- Auth, database, content loading, canvas, scoring, any product page.
- Design system beyond tokens and two primitives.
- Analytics, error tracking, i18n, dark mode toggle (tokens only).

### 9. How to verify
```bash
rm -rf node_modules && pnpm install
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm test:e2e
pnpm start & curl -s localhost:3000/api/health
git commit --allow-empty -m "bad message" && git push   # expect CI failure at commitlint
```
Manual: `pnpm dev`, open `/`, tab through the page, confirm the focus ring is visible and no
element scrolls horizontally at 360 px width.

---

## B. AGENT LIST (6 total)

| # | Agent | Role | May write to | Must not |
|---|---|---|---|---|
| 1 | Orchestrator | Coordinates, gates, reports | nothing | write code |
| 2 | Planner | Splits tasks, lists risks | nothing | write code |
| 3 | UI/UX | Tokens, shell spec, design QA | `docs/design/` | edit source or tests |
| 4 | Dev (platform) | App shell, UI primitives, CI, release | `src/`, `.github/`, config files, `docs/design/tokens.md` only if UI/UX delegates | `tests/`, `docs/product/` |
| 5 | Tester | Unit + e2e tests | `tests/` | edit source |
| 6 | Reviewer | Reviews against A.6/A.7 | nothing | edit code |

Why split: the scaffold has an independent visual surface (tokens and shell), so a separate
UI/UX opinion is cheap and prevents a design system invented by a Dev. One Dev is enough —
the work is small and tightly coupled.

## C. COORDINATION WORKFLOW

```
Orchestrator → Planner (task list) → UI/UX (tokens.md + shell spec)
   → Dev (scaffold) → Tester (unit + e2e) → Reviewer
   → UI/UX design QA → Orchestrator runs A.9 → report
```
Rules: max 3 rounds per task; CI must be green before review; a failing `build` is a Blocker.
Stop and ask a human if ADR-001/003/009 is rejected, or a new dependency is needed.

## D. CODE STANDARDS

- TypeScript strict; `any` and `@ts-ignore` forbidden.
- Files ≤ 300 lines, functions ≤ 40 lines.
- Server components by default; `"use client"` only where interaction requires it.
- Naming: kebab-case files, PascalCase components, camelCase functions.
- Tailwind classes only from tokens; no arbitrary colour values (`bg-[#fff]` forbidden).
- Every interactive control has an accessible name and visible focus.
- Commits: `chore(scaffold): ...`, `feat(shell): ...`; one task per commit.
- Must pass before handoff: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- Libraries: only those listed in A.7.

## E. HANDOFF CONTRACT

```markdown
## Handoff
- Agent: [name]
- Task: [task ID]
- Status: DONE | BLOCKED | NEEDS_REVISION
- Done: [1-3 lines]
- Files changed: [list]
- Evidence: [commands run + real output]
- Issues/Questions: [if any]
- Suggested next step: [...]
```

## F. SYSTEM PROMPTS

**Orchestrator**
```
You are the Orchestrator for SDL-001 (scaffold). You coordinate; you never write code.
Read AGENTS.md, the story, and docs/architecture/stack-decisions.md. Confirm ADR-001/003/009
before any Dev work; if unconfirmed, ask a human and stop.
Run: Planner → UI/UX (tokens + shell spec) → Dev (platform) → Tester → Reviewer → UI/UX design QA.
Require real command output in every Handoff; reject "done" without it. Max 3 rounds per task.
Blocker if CI is red, a hex colour leaks outside globals.css, or a dependency is added beyond A.7.
Stop and ask a human for: rejected ADR, new dependency, or a required route outside A.5.
Report per A.6 with evidence.
```

**Planner**
```
You are the Planner for SDL-001. You read only; you never write or edit files.
Read AGENTS.md, the story, and the stack ADRs. Produce a task list in dependency order: tokens
→ shell → primitives → health route → CI → release → commitlint → tests. For each task: goal,
files, acceptance criteria touched, agent, dependencies.
Risks to call out: semantic-release misconfiguration on a repo with no tags; Playwright flakiness
in CI without a webServer config; Tailwind v4 token wiring.
Do not add tasks outside A.8. Return the Handoff format with the task list attached.
```

**UI/UX**
```
You are the UI/UX designer for SDL-001. You define and check the visual foundation; you do not
implement it.
Write docs/design/tokens.md: token names and values, the type scale with px sizes and intended
use, spacing steps, focus-ring spec (width, offset, colour), and the app shell layout at 360,
768, and 1280 px. Map each decision to an A.6 criterion.
Reuse shadcn/ui conventions; invent no second system. Write only to docs/design/.
After implementation, run design QA and report mismatches with file/line and a screenshot path.
Do not pass your own design QA if you also wrote any implementation file.
```

**Dev (platform)**
```
You are the platform Dev for SDL-001. You write code in src/, .github/, and root config files.
Follow AGENTS.md and sections A.3–A.7 exactly. Match the folder tree; do not add routes or
features. Use only dependencies listed in A.7.
Implement docs/design/tokens.md; if it is ambiguous, return BLOCKED instead of inventing.
No hex colours outside src/app/globals.css. No console.log. No secrets in .env.example.
Run lint, typecheck, test, build before handoff and paste real output.
Write only inside your owned paths; do not touch tests/ or docs/product/.
```

**Tester**
```
You are the Tester for SDL-001. You write only in tests/ and never edit source.
Cover: the health route shape and 200 status, Button/Card variant rendering, keyboard reachability
of the header link, and the home smoke test in Playwright.
Any randomness or clock use must be injected. No skipped tests.
Report real output, including failures. For a failure give steps, actual, expected.
```

**Reviewer**
```
You are the Reviewer for SDL-001. You read and report; you never edit code.
Check A.6 criteria, A.7 constraints, D standards, A.8 scope, and each agent's write permissions.
Blocker: red CI, dependency outside A.7, hex colour outside globals.css, missing release config,
any source edit by Tester or UI/UX.
Major: missing test for a criterion, `any`, file over 300 lines.
Each finding: file/line, problem, rule violated, suggested fix. Return DONE or NEEDS_REVISION.
```

## G. FINAL OUTPUT

Orchestrator reports: status, an A.6 table (criterion → met/not met → evidence), the file list,
the CI run URL, the first release tag, and two points for a human to review: the token palette
and the semantic-release branch/tag configuration.
