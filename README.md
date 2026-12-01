# System Design Lab

A practice gym for system design: short lessons, real design challenges on a canvas, and
deterministic feedback that names the architectural decision you missed.

**Status:** product definition and work breakdown complete. No application code yet — the build
starts with [SDL-001](docs/agent-stories/SDL-001-foundation.md).

## The loop

Learn → practice → get scored → see mastery.

1. Read an ordered lesson (12 modules, 9 competencies).
2. Open a challenge with numeric targets and a visible rubric.
3. Draw the design on a canvas of architecture components.
4. Submit. Every point traces to a check with a written reason.
5. Retry, and watch competency mastery move.

## Why it is different

- **Practice is the product**, not the reading.
- **Scores are explainable.** Rule-based checks on a design graph, no black box, no AI guessing.
- **Mastery is per competency**, so you know which gap to close next.

## Docs

| Doc | What it answers |
|---|---|
| [Product brief](docs/product/product-brief.md) | Who it is for, scope, metrics, risks |
| [Curriculum map](docs/product/curriculum-map.md) | Modules, lessons, challenges, competencies |
| [Backlog](docs/product/backlog.md) | Epics, RICE, dependency order |
| [Roadmap](docs/product/roadmap.md) | Four phases and what is deliberately deferred |
| [Stack decisions](docs/architecture/stack-decisions.md) | ADR-001..009 |
| [Agent stories](docs/agent-stories/README.md) | 12 build assignments for agent teams |
| [AGENTS.md](AGENTS.md) | The contract every agent reads first |

## Build order

| Phase | Stories | Ends when |
|---|---|---|
| 0 Foundation | SDL-001, SDL-002 | CI is green and content is validated |
| 1 Learn | SDL-003, SDL-004, SDL-005 | A signed-in user can read and complete lessons |
| 2 Practice | SDL-006, SDL-007, SDL-008, SDL-009 | A design can be drawn, scored, and retried |
| 3 Prove | SDL-010, SDL-011, SDL-012 | Mastery is visible, content is contributable, designs are shareable |

## Process

Every story is a GitHub issue. One issue → one branch → one pull request. Merges to `main` go
through `semantic-release`; versions and the changelog are generated, never hand-edited.
See [AGENTS.md](AGENTS.md) for the full protocol.

## Stack

Next.js 15 (App Router) · TypeScript strict · Tailwind + shadcn/ui · Postgres + Drizzle ·
Auth.js (GitHub) · React Flow · MDX content · Vitest + Playwright · Vercel.
