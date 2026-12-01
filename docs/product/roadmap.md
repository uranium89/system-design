# Roadmap

No dates. Each phase ends when its exit criteria are met. Phases are sequential because each
one is the substrate for the next; inside a phase, stories run in the order in the backlog.

## Phase 0 — Foundation (sprint 1)

Stories: SDL-001, SDL-002

Exit criteria:
- A deployed preview URL serves a shell page, and CI is green on `main`.
- `pnpm content:validate` fails a PR that adds a malformed challenge.
- One sample module + challenge exists in `content/`.

Risk: over-engineering the scaffold. Cap at the folder skeleton and the pipeline; no UI kit
beyond tokens and two components.

## Phase 1 — Learn (sprint 2)

Stories: SDL-003, SDL-004, SDL-005

Exit criteria:
- A signed-in user can browse 12 modules, read a lesson, and see it marked complete after
  reloading on another device.
- Completion and streak are computed by pure functions with unit tests.

Value check: after this phase we can already validate demand ("will people read an ordered
curriculum?") without the canvas.

## Phase 2 — Practice (sprints 3–5)

Stories: SDL-006, SDL-007, SDL-008, SDL-009

Exit criteria:
- A user can open a challenge, draw a design, submit, get a score with per-check reasons, and
  retry.
- 12 challenges with rubrics pass `content:validate`; each rubric was reviewed by two engineers.
- Scorer output is deterministic: same graph + same rubric version = same score, proven by a
  fixture test.

Value check: this is the differentiator. If scored practice does not produce a second,
better attempt from real users, the thesis is wrong and the next phase should change.

## Phase 3 — Prove (sprint 6)

Stories: SDL-010, SDL-011, SDL-012

Exit criteria:
- Dashboard shows weakest competencies and a readiness summary.
- A contributor adds a lesson + challenge through a PR, and CI catches a broken rubric.
- A design can be shared as a read-only link.

## Phase 4 — Deferred (not planned)

Held back deliberately. Each needs a decision, not just engineering:

| Candidate | Why deferred | Decision needed |
|---|---|---|
| LLM review / tutor | Non-deterministic, per-submission cost, would mask rubric quality | Is AI a feature or the product? Budget per user? |
| Load simulation sandbox | Large build; needs a sandbox runtime and cost model | Does simulation teach more than the rubric? |
| Real-time collaboration | Multiplayer infra, presence, conflict resolution | Is the mentor use case real? |
| Billing & teams | Changes auth, data model, and content gating | Pricing model first |
| Timed interview mode | Small build, big perceived value | Might be pulled forward if interview-first is confirmed |

## Milestones (GitHub)

| Milestone | Stories |
|---|---|
| `M0 Foundation` | SDL-001, SDL-002 |
| `M1 Learn` | SDL-003, SDL-004, SDL-005 |
| `M2 Practice` | SDL-006, SDL-007, SDL-008, SDL-009 |
| `M3 Prove` | SDL-010, SDL-011, SDL-012 |
