# Stack Decisions

Short ADRs. Each is reversible until the story that depends on it ships. Anything marked
**needs confirmation** should be confirmed by the Tech Lead before SDL-001 starts.

## ADR-001 — Next.js App Router, single app (not a monorepo)

**Decision:** one Next.js 15 app, TypeScript strict, `src/` layout.

**Why:** the product is one web surface with a small backend. A monorepo adds build and
permission complexity for agents without buying anything. Directory ownership inside one app is
enough to parallelise Devs.

**Rejected:** monorepo with `apps/web` + `packages/domain`; separate API service.

**Reversal cost:** medium. `src/domain` is already dependency-free, so it can be lifted into a
package later.

## ADR-002 — Postgres + Drizzle

**Decision:** Postgres (Neon in production, Docker Compose locally) with Drizzle ORM and
drizzle-kit migrations.

**Why:** progress, attempts, and scores are relational and small. Drizzle keeps SQL visible,
which makes review by agents predictable, and its types are generated from the schema, which
reduces drift between `src/db` and `src/domain`.

**Rejected:** Prisma (heavier generation step, more magic for reviewers), SQLite (Neon/Vercel
fit and concurrent writes).

## ADR-003 — Auth.js v5 with GitHub OAuth

**Decision:** Auth.js (NextAuth v5) with the Drizzle adapter, GitHub provider only for v1.

**Why:** the audience is developers, so GitHub is the lowest-friction sign-in, and it avoids
building password reset, email verification, and breach handling in v1.

**Rejected:** email magic links (needs transactional email), custom auth (security surface).

**Note:** adding a second provider later must not change the `users` table shape.

## ADR-004 — React Flow for the design canvas

**Decision:** `@xyflow/react` for the canvas; the diagram is persisted as a JSON graph
(`nodes[]`, `edges[]`), not as an image.

**Why:** nodes/edges/pan/zoom/handles are exactly the interaction we need, and a JSON graph is
what the scoring engine consumes. A raster or free-form canvas would make scoring impossible.

**Rejected:** Excalidraw/tldraw (free-form drawing, hard to score), custom SVG canvas.

**Constraint:** node `data.kind` values come from a fixed vocabulary
(`client`, `gateway`, `service`, `cache`, `database`, `queue`, `storage`, `worker`, `external`).
Free text is allowed only in `data.label` and `data.notes`.

## ADR-005 — Content as files, validated by Zod

**Decision:** MDX lessons + JSON challenge definitions in `content/`, parsed with Zod schemas,
validated in CI and at build time.

**Why:** content is reviewable in a PR, diffable, and needs no CMS or admin UI in v1. A broken
rubric fails CI instead of reaching a learner.

**Rejected:** headless CMS (cost, auth surface, another moving part), database-stored content
(harder to review).

## ADR-006 — Rule-based scoring, not AI grading

**Decision:** scoring is deterministic: a graph is checked against a rubric of declarative
rules. Each rule returns pass/fail + explanation + points.

**Why:** trust. A learner must be able to trace every lost point to a decision. Deterministic
rules are also free, instant, testable, and reproducible — which makes them reviewable by
agents.

**Rejected for v1:** LLM grading (non-deterministic, costly, hard to test, and it would hide
rubric quality problems behind plausible prose).

**Reversal cost:** low. The scorer returns a `ScoreResult`; an LLM grader can be added later as
another producer of the same shape, behind a flag.

## ADR-007 — Vitest + Playwright

**Decision:** Vitest for `src/domain` and repositories; Playwright for user flows.

**Why:** domain logic must be testable without a browser; the canvas and auth flows must be
tested with a real browser. Two runners, clearly split, avoids agents writing brittle
component tests for logic.

## ADR-008 — Conventional Commits + semantic-release

**Decision:** `semantic-release` on `main`, Conventional Commits enforced by commitlint in CI.

**Why:** required by the team's release process. Versions and `CHANGELOG.md` are generated, never
hand-edited.

## ADR-009 — Package manager: pnpm

**Decision:** `pnpm` with a committed lockfile.

**Why:** fast, strict about undeclared dependencies, and CI-cache friendly on Vercel.

## Needs confirmation before SDL-001

1. ADR-001: single app vs monorepo.
2. ADR-003: GitHub-only sign-in acceptable for launch?
3. Neon vs any other Postgres host (affects local dev instructions).
