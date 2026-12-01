# AGENTS.md — shared rules for every agent working in this repo

This file is the long-lived contract. A story in `docs/agent-stories/` only carries what is
specific to that story. If a story and this file disagree, stop and ask the Orchestrator.

## Product

**System Design Lab** — a hands-on app where developers learn system design and practice it on
a real canvas, with deterministic feedback. See `docs/product/product-brief.md`.

## Stack (decided in `docs/architecture/stack-decisions.md`)

- Next.js 15 (App Router) + React 19, TypeScript `strict`
- Tailwind CSS v4 + shadcn/ui (Radix primitives)
- Postgres (Neon in production, Docker locally) + Drizzle ORM + drizzle-kit migrations
- Auth.js v5 (GitHub OAuth) with the Drizzle adapter
- Diagram canvas: `@xyflow/react` (React Flow)
- Content: MDX files under `content/`, validated by Zod at build time
- Tests: Vitest (unit/domain), Playwright (e2e)
- Hosting: Vercel. Package manager: `pnpm`.

## Commands (must exist after SDL-001)

```bash
pnpm dev            # local dev
pnpm build          # production build
pnpm lint           # eslint
pnpm typecheck      # tsc --noEmit
pnpm test           # vitest run
pnpm test:e2e       # playwright
pnpm content:validate   # validates content/ against schemas
```

Every handoff runs `pnpm lint && pnpm typecheck && pnpm test`. UI stories also run
`pnpm test:e2e`.

## Directory ownership

| Path | Owner |
|---|---|
| `src/domain/**` | domain Dev (pure logic, no I/O, no React) |
| `src/db/**` | data Dev (schema, migrations, repositories) |
| `src/app/**` | web Dev (routes, server actions, layouts) |
| `src/components/**`, `src/styles/**` | web Dev, guided by the UI/UX spec |
| `content/**` | content Dev |
| `tests/**` | Tester |
| `docs/design/**` | UI/UX |
| `docs/product/**`, `docs/agent-stories/**` | Product Owner |

An agent writes only inside its owned paths for the current story.

## Architecture boundaries

- `src/domain` must not import `src/app`, `src/components`, `src/db`, or `next/*`. It is pure
  TypeScript and must be testable without a browser or database.
- `src/app` must not contain business rules; it calls `src/domain` or a repository.
- `src/db` must not import `src/components`.
- No `any`, no `@ts-ignore` without a one-line reason comment.
- No new dependency without an ADR in `docs/architecture/` approved by a human.

## Git, issues, releases

- **Every story is a GitHub issue.** The issue body links its story file. Work starts only from
  an open issue.
- **One issue → one branch → one pull request.** Branch: `feat/SDL-00X-short-name`.
- PR body starts with `Closes #<issue>`.
- Commits follow Conventional Commits: `feat(canvas): add node palette`. This feeds
  `semantic-release`; the repo uses `feat`/`fix`/`perf`/`refactor`/`docs`/`test`/`chore` only.
- **No manual version bumps, no hand-edited `CHANGELOG.md`.** `semantic-release` owns both on
  merge to `main`.
- Never merge your own PR; the Reviewer approves.
- Do not rewrite history on `main`.

## Definition of done (any story)

1. Acceptance criteria in section A.6 all met, each with evidence.
2. `pnpm lint`, `pnpm typecheck`, `pnpm test` pass locally and in CI.
3. Tests cover every acceptance criterion, including edge and error cases.
4. No scope creep: only files listed in the task.
5. Handoff contract (section E of the story) filled in with real command output.
6. Reviewer returned `DONE` with no Blocker or Major finding.

## Forbidden everywhere

- Hard-coded secrets, tokens, or connection strings.
- `console.log` left in committed code.
- Disabling a test or loosening an assertion to get green.
- Editing `content/` to make a failing test pass.
- Touching `.github/workflows/**` outside the story that owns CI.
