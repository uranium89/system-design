# SDL-007 Build the design canvas editor

> **Assumptions:** React Flow (`@xyflow/react`) is the canvas engine (ADR-004). The diagram is a
> JSON graph with a fixed node vocabulary, because SDL-008 scores that graph, not pixels.
> **Phase:** 2 · **Milestone:** M2 · **Depends on:** SDL-003, SDL-006

## A. STORY

### 1. Goal
As a learner, I want to draw my design as connected components and have it saved, so that I can
iterate on a real artifact instead of describing it in prose.

### 2. Background
The attempt exists after SDL-006 with an empty graph. This story makes it a workspace: a palette
of architecture components, connections, autosave, and reliable reload. The graph model is the
contract with the scorer, so it is defined here and frozen; SDL-008 consumes it without changes.

### 3. Technical context
- `@xyflow/react` v12, React 19, Next.js App Router, Drizzle.
- Canvas is a client component; persistence is a server action.
- Target tree:

```
src/domain/graph/types.ts          # DesignGraph, GraphNode, GraphEdge
src/domain/graph/schema.ts         # zod parseDesignGraph
src/domain/graph/mutate.ts         # pure add/remove/connect helpers
src/app/challenges/[challengeId]/design/page.tsx
src/components/canvas/canvas-shell.tsx      # client root
src/components/canvas/node-palette.tsx
src/components/canvas/design-node.tsx
src/components/canvas/canvas-toolbar.tsx    # zoom, fit, undo, save state
src/components/canvas/use-autosave.ts
src/app/challenges/actions.ts               # + saveGraph, getAttemptForEditing
docs/design/canvas.md
tests/unit/graph-schema.test.ts
tests/unit/graph-mutate.test.ts
tests/e2e/canvas.spec.ts
```

### 4. API / interface contract
```ts
// src/domain/graph/types.ts
export interface GraphNode {
  id: string;                 // uuid v4 string, client-generated
  kind: NodeKind;             // from SDL-002
  label: string;              // 1..60 chars
  position: { x: number; y: number };  // -100000..100000
  notes?: string;             // <= 500 chars
}
export interface GraphEdge { id: string; source: string; target: string; label?: string }
export interface DesignGraph { version: 1; nodes: GraphNode[]; edges: GraphEdge[] }
export const EMPTY_GRAPH: DesignGraph;

export function parseDesignGraph(input: unknown): DesignGraph;  // throws GraphValidationError
export const GRAPH_LIMITS: { maxNodes: 60; maxEdges: 120; maxLabel: 60; maxNotes: 500 };

// src/domain/graph/mutate.ts (pure, no React)
export function addNode(g: DesignGraph, node: GraphNode): DesignGraph;
export function removeNode(g: DesignGraph, nodeId: string): DesignGraph; // also drops its edges
export function connect(g: DesignGraph, edge: GraphEdge): DesignGraph;   // rejects self-loop, duplicate pair, dangling ref
export function moveNode(g: DesignGraph, nodeId: string, position: { x: number; y: number }): DesignGraph;

// server actions
export async function getAttemptForEditing(input: { attemptId: string }):
  Promise<{ ok: true; attempt: { id: string; challengeId: string; graph: DesignGraph; status: string } }
        | { ok: false; error: "unauthenticated" | "not_found" | "forbidden" | "invalid" }>;
export async function saveGraph(input: { attemptId: string; graph: unknown }):
  Promise<{ ok: true; savedAt: string } | { ok: false; error: "unauthenticated" | "forbidden" | "invalid" | "conflict" }>;
```
Rules: ownership is checked server-side on every read and write; `saveGraph` rejects a
`status !== "draft"` attempt with `conflict`; `graph` is parsed with `parseDesignGraph` before it
touches the database.

### 5. Requirements
1. `/challenges/[challengeId]/design` opens the user's draft attempt; if none exists, it creates
   one (reusing `startAttempt`) and redirects to the same URL.
2. The palette lists the nine node kinds with an icon and a label; clicking one adds it at the
   centre of the viewport, and `Enter` on a focused palette item does the same.
3. Nodes render kind-specific styling (colour + icon + text label, never colour alone), are
   draggable, and keep their position after reload.
4. Edges connect by dragging from a node handle to another node; self-loops and duplicate pairs
   are refused with a short inline message.
5. Selecting a node opens an inspector to edit `label` (required, ≤ 60) and `notes` (≤ 500); an
   empty label blocks the save with a field message.
6. `Delete`/`Backspace` removes the selected node and its edges; `Cmd/Ctrl+Z` undoes the last 20
   mutations; `Cmd/Ctrl+Shift+Z` redoes.
7. Autosave: 1500 ms after the last change, one `saveGraph` call; the toolbar shows `Saving…` →
   `Saved 12:04` or `Not saved — retry`. A failed save keeps the graph in memory and retries on
   the next change.
8. Leaving the page with unsaved changes shows a browser confirmation.
9. An attempt owned by another user returns `forbidden` and the page shows a 404, not a 403
   (no existence leak).
10. The canvas works with a keyboard-only path: palette → node focus → inspector → connect via
    the inspector's "Connect to…" select (the drag path is an enhancement, not the only path).

### 6. Acceptance criteria
- [ ] Adding a node, waiting 2 s, reloading restores the node with the same kind, label, and position (±1 px).
- [ ] `removeNode` drops the node and every edge touching it (unit test).
- [ ] `connect` rejects a self-loop, a duplicate `(source,target)` pair, and an edge to a missing node (three unit tests).
- [ ] `parseDesignGraph` rejects: 61 nodes, an unknown `kind`, a 61-character label, a dangling edge, a duplicate node id. Each returns a field path.
- [ ] `saveGraph` with another user's attempt returns `forbidden` and changes no row.
- [ ] `saveGraph` on a submitted attempt returns `conflict`.
- [ ] Typing in the label field triggers exactly one save 1500 ms after the last keystroke (assert call count in an e2e with a fake timer or a network spy).
- [ ] A forced save failure shows `Not saved — retry` and the graph is still on screen.
- [ ] Reload after a failed save restores the last successful graph, not the failed one.
- [ ] Keyboard: `Tab` reaches palette → canvas → inspector; `Delete` on a focused node removes it.
- [ ] At 360 px the page does not scroll horizontally; the palette collapses into a drawer.
- [ ] `pnpm test:e2e -- canvas` covers: add → connect → label → autosave → reload → delete → undo.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass.

### 7. Constraints
- May use: `@xyflow/react`, `zod`, existing primitives, `nanoid` or `crypto.randomUUID`.
- Must not: add a second canvas/drawing library, store the diagram as an image or SVG, add
  free-form drawing, add real-time collaboration, change the `DesignGraph` shape without an ADR,
  or run scoring (SDL-008).
- `src/domain/graph/**` must be pure: no React, no `@xyflow` imports, no `window`.
- No `any` in the graph types; `parseDesignGraph` is the only entry for untrusted input.

### 8. Out of scope
- Submit and scoring (SDL-008, SDL-009), share links (SDL-012).
- Templates/starter diagrams, auto-layout, grouping, comments, multi-select, copy/paste.
- Mobile drawing gestures beyond pan/zoom.

### 9. How to verify
```bash
pnpm test tests/unit/graph-schema.test.ts tests/unit/graph-mutate.test.ts
pnpm test:e2e -- canvas
# persistence
psql "$DATABASE_URL" -c "select jsonb_array_length(graph->'nodes') from attempts where id='<id>';"
```

---

## B. AGENT LIST (7 total)

| # | Agent | Role | May write to | Must not |
|---|---|---|---|---|
| 1 | Orchestrator | Coordinates, gates | nothing | write code |
| 2 | Planner | Task split | nothing | write code |
| 3 | UI/UX | Canvas spec, design QA | `docs/design/` | source, tests |
| 4 | Dev (domain) | `src/domain/graph/**` | that path | React, `src/app/`, tests |
| 5 | Dev (canvas) | `src/components/canvas/**`, design route | those paths | `src/domain/graph/**`, `src/db/`, tests |
| 6 | Tester | Tests | `tests/` | source |
| 7 | Reviewer | Review | nothing | edit code |

Why: the graph model is the scorer's contract and must be reviewed without canvas concerns; the
canvas is the largest single UI build in the product and deserves its own owner plus a design spec.

## C. COORDINATION WORKFLOW

```
Orchestrator → Planner → UI/UX (canvas.md) → accept spec
   → Dev(domain: types, schema, mutate) → Tester (graph unit tests)
   → Dev(canvas: route, palette, nodes, autosave, actions)
   → Tester (e2e) → UI/UX design QA → Reviewer → A.9
```
The graph contract is frozen after the domain tests pass; any change requires a human decision.
Max 3 rounds. A canvas that cannot be driven by keyboard is a Blocker.

## D. CODE STANDARDS

- Canvas state is local; the server is the source of truth only on load and after a successful save.
- Debounce is implemented in one hook (`use-autosave.ts`), not scattered.
- Undo history is a bounded array (20) of immutable graph snapshots; no mutation of a snapshot.
- Node styling uses tokens and kind → class maps; no inline hex.
- Event handlers are typed; no `any` for React Flow callbacks.
- Files ≤ 300 lines; split components rather than growing one file.
- Must pass: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`.

## E. HANDOFF CONTRACT

Standard block. Evidence: unit test output, e2e output, a screenshot of the canvas at 1280 and
360 px, the DB node count after reload, and the save-call count for the debounce test.

## F. SYSTEM PROMPTS

**Orchestrator**
```
You are the Orchestrator for SDL-007. You coordinate; you never write code.
Order: Planner → UI/UX → accept spec → Dev(domain) → Tester(domain) → Dev(canvas) → Tester(e2e) →
UI/UX design QA → Reviewer.
Freeze DesignGraph after domain tests pass. Blocker: graph shape changed without an ADR, keyboard-
only path missing, save without ownership check, image-based persistence, scoring code appearing.
Max 3 rounds. Report per A.6 with real evidence and screenshot paths.
```

**Planner**
```
You are the Planner for SDL-007. Read only.
Tasks: graph types + zod schema; pure mutations; server read/write actions with ownership; route +
draft creation; palette; node rendering; edge creation; inspector; undo/redo; autosave hook; unsaved
guard; e2e.
Risks: React Flow v12 + React 19 compatibility, controlled vs uncontrolled node state, autosave
races overwriting newer graphs, undo interacting with autosave, 360 px layout.
Return tasks and the Handoff block.
```

**UI/UX**
```
You are the UI/UX designer for SDL-007. Write only docs/design/canvas.md.
Specify: layout at 360/768/1280 px (palette, canvas, inspector), node appearance per kind (colour
+ icon + label), selection and focus states, edge styling, toolbar (zoom, fit, undo/redo, save
status), empty state, error and conflict banners, keyboard map, and the drawer behaviour on narrow
screens. Every state (empty, loading, saving, saved, failed, conflict) must be specified.
Map decisions to A.6 criteria. Run design QA after implementation.
```

**Dev (domain)**
```
You are the domain Dev for SDL-007. You write only src/domain/graph/**.
Implement types, the zod schema with GRAPH_LIMITS, parseDesignGraph with precise field paths, and
the pure mutations. No React, no @xyflow, no window. Every function returns a new graph.
Reject invalid input with GraphValidationError, never partially apply a mutation.
Do not touch app or components. Run lint, typecheck, test and paste output.
```

**Dev (canvas)**
```
You are the canvas Dev for SDL-007. You write the design route and src/components/canvas/**.
Implement A.5 exactly. Load through getAttemptForEditing, save through saveGraph; never write SQL.
Keep one autosave hook and one undo stack. Provide the keyboard connect path through the inspector.
Do not edit src/domain/graph/**; return BLOCKED if the contract is insufficient.
Run lint, typecheck, test, e2e, build and paste real output.
```

**Tester**
```
You are the Tester for SDL-007. Write only in tests/.
Cover every A.6 criterion: schema rejections with field paths, mutation edge cases, ownership
forbidden, conflict on submitted attempt, debounce call count, failed-save recovery, reload
persistence, keyboard delete, 360 px layout, full e2e flow.
No skipped tests. Report real output including failures.
```

**Reviewer**
```
You are the Reviewer for SDL-007. Read only.
Check A.6, A.7, D, A.8, write permissions, design QA.
Blocker: graph contract drift, missing ownership check, keyboard path absent, autosave losing data,
React/`any` in domain, scope creep into scoring or sharing.
Return DONE or NEEDS_REVISION with file/line findings.
```

## G. FINAL OUTPUT

Status, A.6 table with evidence, changed files, screenshots, and three points for a human: whether
nine node kinds express the 12 planned challenges, whether autosave-only (no explicit save button)
is safe, and whether keyboard-only design work is acceptable for the first release.
