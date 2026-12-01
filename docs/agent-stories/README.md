# Agent coding stories

Twelve stories that build System Design Lab end to end. Each file is a complete work
assignment for one orchestrator and its sub-agents: goal, requirements, machine-verifiable
acceptance criteria, write permissions per agent, coordination rules, code standards, a handoff
contract, and a tailored system prompt per role.

These are a practical template, not an industry standard. They follow the `agent-coding-story`
skill: small scope, one goal per story, evidence over claims, capped revision loops.

## Index

| Story | Title | Phase | Agents | GitHub issue |
|---|---|---|---|---|
| [SDL-001](SDL-001-foundation.md) | Scaffold the app foundation | 0 | 6 | [#1](https://github.com/uranium89/system-design/issues/1) |
| [SDL-002](SDL-002-content-model.md) | Build the curriculum content model and loader | 0 | 6 | [#2](https://github.com/uranium89/system-design/issues/2) |
| [SDL-003](SDL-003-auth.md) | Add authentication and user profile | 1 | 8 | [#3](https://github.com/uranium89/system-design/issues/3) |
| [SDL-004](SDL-004-learn.md) | Browse the curriculum and read lessons | 1 | 6 | [#4](https://github.com/uranium89/system-design/issues/4) |
| [SDL-005](SDL-005-progress.md) | Track lesson progress and streak | 1 | 6 | [#5](https://github.com/uranium89/system-design/issues/5) |
| [SDL-006](SDL-006-challenges.md) | Browse challenges and open a challenge brief | 2 | 6 | [#6](https://github.com/uranium89/system-design/issues/6) |
| [SDL-007](SDL-007-canvas.md) | Build the design canvas editor | 2 | 7 | [#7](https://github.com/uranium89/system-design/issues/7) |
| [SDL-008](SDL-008-scoring.md) | Build the rule-based design scoring engine | 2 | 6 | [#8](https://github.com/uranium89/system-design/issues/8) |
| [SDL-009](SDL-009-feedback.md) | Submit a design and show the feedback report | 2 | 7 | [#9](https://github.com/uranium89/system-design/issues/9) |
| [SDL-010](SDL-010-dashboard.md) | Show mastery dashboard and readiness | 3 | 7 | [#10](https://github.com/uranium89/system-design/issues/10) |
| [SDL-011](SDL-011-authoring.md) | Add the content authoring and review pipeline | 3 | 6 | [#11](https://github.com/uranium89/system-design/issues/11) |
| [SDL-012](SDL-012-share.md) | Share a read-only design link | 3 | 7 | [#12](https://github.com/uranium89/system-design/issues/12) |

Total: 12 stories, 78 agent assignments, 4 phases. `issue-map.json` maps each story id to its issue.

## How to run a story

1. Open the GitHub issue for the story. It links the file here.
2. Give the Orchestrator **only**: `AGENTS.md`, the story file, the linked issue, and the repo.
   It fetches the rest through its agents.
3. The Orchestrator runs the workflow in section C: Planner → (UI/UX) → Dev → Tester →
   (Security) → Reviewer → final verification.
4. Every agent returns the Handoff block (section E). No handoff without real command output.
5. Max 3 revision rounds per task; then stop and ask a human.
6. On `DONE`, open a PR that starts with `Closes #<issue>`. The Reviewer approves; the author
   never merges their own PR.
7. Merge to `main` → `semantic-release` tags and updates `CHANGELOG.md`. No manual version bumps.

## Rules that apply to every story

- **The Orchestrator never writes code.** Separation between doer and checker is the whole point.
- **The Tester never edits source; the Reviewer never edits anything.** Evidence, not opinion.
- **Write permissions are enforced by directory**, not only by prompt. See the ownership table in
  `AGENTS.md`.
- **No fake green.** Skipping tests, loosening assertions, or editing content to pass is a
  Blocker.
- **Stop conditions are real.** New dependency, API contract change, conflicting requirements,
  out-of-scope work, or a security risk means escalate to a human, not improvise.
- **Small stories, one goal.** If a story grows past ~5 requirements, split it.

## Deliberate omissions

These are deferred with a stated reason in `docs/product/roadmap.md` Phase 4: LLM grading, load
simulation, real-time collaboration, billing, mobile, i18n. They are not forgotten, they are
unfunded decisions.

## Files

```
docs/product/product-brief.md       vision, personas, scope, metrics, risks
docs/product/curriculum-map.md      12 modules, 9 competencies, content rules
docs/product/backlog.md             epics, RICE, dependency order
docs/product/roadmap.md             4 phases + deferred list
docs/architecture/stack-decisions.md  ADR-001..009
docs/agent-stories/                 this folder
AGENTS.md                           the contract every agent reads first
```
