# SDL-008 Build the rule-based design scoring engine

> **Assumptions:** scoring is deterministic and pure (ADR-006). This story ships no UI; SDL-009
> renders the result. The rubric check kinds are the ones defined in SDL-002 and frozen.
> **Phase:** 2 · **Milestone:** M2 · **Depends on:** SDL-002

## A. STORY

### 1. Goal
As a learner, I want every point in my score traceable to a specific check, so that feedback
teaches a decision instead of hiding behind a number.

### 2. Background
This is the differentiator. A challenge rubric declares checks ("has a cache between service and
database", "no client edge directly to a database"). The engine evaluates those checks against
the design graph and returns pass/fail with a human-readable reason. Building it before the
submit UI lets the rubric be validated against the graph model on paper and in tests.

### 3. Technical context
- Pure TypeScript in `src/domain/scoring/`; no database, no React, no network.
- Inputs: `DesignGraph` (SDL-007) and `Challenge["rubric"]` (SDL-002).
- Target tree:

```
src/domain/scoring/types.ts        # ScoreResult, CheckResult
src/domain/scoring/evaluate.ts     # evaluateDesign(graph, rubric)
src/domain/scoring/rules/requires-node.ts
src/domain/scoring/rules/forbids-node.ts
src/domain/scoring/rules/requires-edge.ts
src/domain/scoring/rules/requires-path.ts
src/domain/scoring/rules/max-count.ts
src/domain/scoring/rules/requires-label.ts
src/domain/scoring/rules/index.ts  # registry keyed by check kind
src/domain/scoring/__fixtures__/   # graphs used by tests
tests/unit/scoring-*.test.ts
```

### 4. API / interface contract
```ts
export interface CheckResult {
  checkId: string;
  kind: RubricCheck["kind"];
  description: string;
  passed: boolean;
  awarded: number;      // points when passed, 0 otherwise
  maxPoints: number;
  rationale: string;    // <= 200 chars, names what was found or missing
}
export interface ScoreResult {
  total: number;        // 0..100, sum of awarded
  maxTotal: number;     // 100
  checks: CheckResult[];       // same order as the rubric
  rubricVersion: string;
}
export function evaluateDesign(graph: DesignGraph, rubric: { version: string; checks: RubricCheck[] }): ScoreResult;
```
Semantics (fixed, do not reinterpret):
- `requires-node`: passes when `count(nodes of kind) >= minCount`.
- `forbids-node`: passes when `count(nodes of kind) === 0`.
- `requires-edge`: passes when a direct edge exists between any node of `fromKind` and any node of `toKind`, in that direction.
- `requires-path`: passes when a directed path of length ≥ 1 exists from any `fromKind` node to any `toKind` node.
- `max-count`: passes when `count(nodes of kind) <= max`.
- `requires-label`: passes when at least one node of `nodeKind` has a label or notes containing any `anyOf` term, case-insensitive.
- Points are awarded in full or not at all. No partial credit.
- `rationale` must name the observed count or the missing element, e.g. `Found 0 cache nodes; at least 1 is required.`
- `evaluateDesign` must not throw on a valid graph; on an invalid graph it throws `GraphValidationError` from the graph parser, not a scoring error.

### 5. Requirements
1. Implement all six check kinds with the semantics above; one file per kind, registered in `rules/index.ts`.
2. `evaluateDesign` validates the rubric (checks sum to 100, ids unique, points ≥ 1) and throws
   `RubricError` with the offending check id otherwise.
3. Deterministic: same graph + same rubric → deep-equal result, independent of node/edge array order.
4. Order-independence is proven: shuffling `nodes` and `edges` yields the same `total` and the
   same per-check `passed` values.
5. `rationale` strings are stable and contain the numbers used in the decision.
6. Path search is breadth-first and terminates on cyclic graphs (fixture with a 3-node cycle).
7. Performance: a 60-node / 120-edge graph scores in < 10 ms on CI (assert with a loop of 100 runs,
   no wall-clock flakiness: measure total time for 100 runs < 1000 ms).
8. `src/domain/scoring` imports nothing from `src/app`, `src/components`, `src/db`, React, or `next`.

### 6. Acceptance criteria
- [ ] Each check kind has at least one passing and one failing unit test (12 tests minimum).
- [ ] `requires-node` with `minCount: 2` and one cache node fails with `Found 1 cache node`.
- [ ] `forbids-node` passes on an empty graph for `kind: "cache"` and fails when a cache exists.
- [ ] `requires-edge` fails when the only connection is indirect; `requires-path` passes for the same graph.
- [ ] `requires-path` returns `true` on a cycle that reaches the target, and `false` when the target is unreachable.
- [ ] `requires-label` is case-insensitive and checks both `label` and `notes`.
- [ ] `max-count` passes at exactly `max` and fails at `max + 1`.
- [ ] A rubric whose points total 99 throws `RubricError` naming the total.
- [ ] Two runs on the same fixture produce identical results; a shuffled-node fixture produces the same `total`.
- [ ] The 6-check `url-shortener` rubric scores an empty graph at exactly the sum of the `forbids-node` checks and reports the missing nodes in each rationale.
- [ ] The 6-check rubric on a well-formed reference design scores 100.
- [ ] 100 evaluations of a 60-node graph complete in under 1000 ms.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` pass.

### 7. Constraints
- May use: nothing beyond the existing `zod` and TypeScript. No new dependency.
- Must not: call an LLM, use randomness, use `Date`, read files at runtime, add partial credit,
  add weights, or add check kinds not listed in A.4.
- Must not modify `content/`, `src/domain/graph/**`, or any UI.
- Rationale text is generated from data, never from a template that hides the count.

### 8. Out of scope
- Rendering feedback (SDL-009), storing scores (SDL-009).
- Suggestions or "next step" hints beyond the rationale.
- Time limits, partial credit, rubric weighting, AI review.

### 9. How to verify
```bash
pnpm test tests/unit/scoring-evaluate.test.ts tests/unit/scoring-rules.test.ts
# determinism
node -e "..." # or a vitest case asserting deep equality across shuffles
```

---

## B. AGENT LIST (6 total)

| # | Agent | Role | May write to | Must not |
|---|---|---|---|---|
| 1 | Orchestrator | Coordinates, gates | nothing | write code |
| 2 | Planner | Task split, rubric audit | nothing | write code |
| 3 | Dev (rules) | `src/domain/scoring/rules/**` | that path | `evaluate.ts`, `types.ts`, tests |
| 4 | Dev (engine) | `src/domain/scoring/evaluate.ts`, `types.ts`, `rules/index.ts` | those files | individual rule files, tests |
| 5 | Tester | Tests + fixtures | `tests/`, `src/domain/scoring/__fixtures__/` | source |
| 6 | Reviewer | Review | nothing | edit code |

Why split rules from the engine: the six rules are independent, and a separate owner prevents one
Dev from bending the semantics to make the engine pass. No UI/UX — no user surface.

## C. COORDINATION WORKFLOW

```
Orchestrator → Planner (also audits the url-shortener rubric against the 6 kinds)
   → Dev(engine: types + registry + rubric validation) → Dev(rules, in parallel per kind)
   → Tester (per-kind pass/fail + determinism + performance) → Reviewer → A.9
```
Parallel rule work is allowed; the registry contract must exist first. Max 3 rounds.

## D. CODE STANDARDS

- Pure functions; no I/O; no `Date`, no `Math.random`.
- Each rule exports `evaluate(graph, check): CheckResult` with the same signature.
- No early `return` that skips building a `rationale`.
- Numbers in rationales come from the same variable used in the comparison (no recomputation).
- Cyclic graphs must not hang; every traversal keeps a `visited` set.
- Files ≤ 300 lines; no `any`; exhaustive `switch` on `check.kind` with a `never` default.
- Must pass: `pnpm lint`, `pnpm typecheck`, `pnpm test`.

## E. HANDOFF CONTRACT

Standard block. Evidence: the per-kind test list, the determinism test, the timing measurement,
and the two reference scores (empty graph, well-formed design).

## F. SYSTEM PROMPTS

**Orchestrator**
```
You are the Orchestrator for SDL-008. You coordinate; you never write code.
Order: Planner (with rubric audit) → Dev(engine) → Dev(rules) → Tester → Reviewer.
Blocker: a rule whose semantics differ from A.4, non-deterministic output, a new check kind, an
LLM call, partial credit, a cyclic graph that hangs.
Ask a human when the url-shortener rubric needs a check the six kinds cannot express.
Max 3 rounds. Report per A.6 with real evidence.
```

**Planner**
```
You are the Planner for SDL-008. Read only.
Tasks: types; rubric validation; registry; six rules; fixtures; tests; timing test.
Also audit content/challenges/url-shortener/challenge.json: for each of its 6 checks, state which
graph facts it needs and whether the graph model can express them. Report gaps instead of inventing
new kinds.
Risks: direction confusion on edges, reachability vs direct edge, cycles, rationale instability,
floating point (there is none — all integers).
Return tasks and the Handoff block.
```

**Dev (rules)**
```
You are the rules Dev for SDL-008. You write only src/domain/scoring/rules/<kind>.ts.
Implement each kind exactly as A.4 defines. Always return a CheckResult with a rationale that
contains the observed number. Handle empty graphs and cycles.
Do not edit evaluate.ts, types.ts, or tests. Do not add a check kind.
Run lint, typecheck, test and paste output.
```

**Dev (engine)**
```
You are the engine Dev for SDL-008. You write types.ts, evaluate.ts, and rules/index.ts.
Validate the rubric (sum 100, unique ids, points >= 1) and throw RubricError. Dispatch through an
exhaustive switch with a never default. Preserve rubric order in the result. Keep the engine free
of I/O.
Do not edit individual rule files or tests. Run lint, typecheck, test and paste output.
```

**Tester**
```
You are the Tester for SDL-008. Write only in tests/ and __fixtures__/.
Cover every A.6 criterion. Build fixtures: empty graph, reference design, cyclic graph, unreachable
target, 60-node graph. Assert determinism by shuffling arrays and comparing. Assert the timing
budget without flakiness (100 runs < 1000 ms).
No skipped tests, no mocking the engine. Report real output including failures.
```

**Reviewer**
```
You are the Reviewer for SDL-008. Read only.
Check A.6, A.7, D, A.8, and that each rule matches A.4 semantics exactly.
Blocker: semantic drift, non-determinism, new kind, I/O or LLM use, missing rationale, hang on a
cycle.
Return DONE or NEEDS_REVISION with file/line findings.
```

## G. FINAL OUTPUT

Status, A.6 table with evidence, the two reference scores, the rubric audit result (does the
6-kind set express the sample rubric?), and two points for a human: whether all-or-nothing points
is the right model, and whether rationales are specific enough to teach.
