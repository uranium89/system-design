# SDL-004 Browse the curriculum and read lessons

> **Assumptions:** MDX is compiled on the server with `next-mdx-remote/rsc`; syntax highlighting
> uses `shiki`. Reading is public; completion is added in SDL-005.
> **Phase:** 1 · **Milestone:** M1 · **Depends on:** SDL-002, SDL-003

## A. STORY

### 1. Goal
As a learner, I want to browse modules and read a lesson with a table of contents and clear
navigation, so that I can follow an ordered path instead of hunting for scattered articles.

### 2. Background
The curriculum exists as validated files after SDL-002 but nothing renders it. This is the first
real user surface: if reading feels worse than a blog, the product fails before practice is
reached. Scope is deliberately read-only — no completion state (SDL-005), no challenges
(SDL-006).

### 3. Technical context
- Next.js App Router server components, `next-mdx-remote/rsc`, `shiki`, Tailwind tokens.
- Data comes from `loadCurriculum()`; no database reads in this story.
- Target tree:

```
src/app/learn/page.tsx                       # module grid
src/app/learn/[moduleId]/page.tsx            # module detail
src/app/learn/[moduleId]/[lessonId]/page.tsx # lesson reader
src/components/content/mdx.tsx               # MDX component map
src/components/content/toc.tsx               # client: scroll-spy TOC
src/components/content/lesson-nav.tsx        # prev/next
src/components/content/prose.tsx             # typography wrapper
src/lib/content/reading-time.ts              # pure: words -> minutes
docs/design/learn.md
tests/unit/reading-time.test.ts
tests/unit/toc.test.ts
tests/e2e/learn.spec.ts
```

### 4. API / interface contract
```ts
// src/lib/content/reading-time.ts
export function readingTimeMinutes(body: string): number;
// 200 words/min, rounded up, minimum 1.

// src/lib/content/toc.ts (pure)
export interface TocEntry { id: string; text: string; depth: 2 | 3 }
export function extractToc(markdown: string): TocEntry[];
// Stable slugs: lowercase, spaces to '-', strip punctuation, dedupe with -2, -3.

// MDX component map must support: h2, h3, p, ul, ol, li, a, code, pre, blockquote,
// table, Callout (variant: "note" | "warning" | "tradeoff"), Diagram (caption, children as pre).
```
Route contract: `/learn` lists modules ordered by `order`; `/learn/[moduleId]` 404s on an
unknown module; `/learn/[moduleId]/[lessonId]` 404s on a lesson that is not in that module.

### 5. Requirements
1. `/learn` shows a module card per module: number, title, summary, lesson count, total minutes,
   competency tags. Cards link to the module page.
2. `/learn/[moduleId]` shows the module summary, its lessons in order with minutes, and a
   "Start" link to the first lesson.
3. The lesson reader shows: breadcrumb (Learn / module / lesson), title, minutes, competency
   tags, prose body, sticky TOC on ≥ 1024 px, prev/next links at the end.
4. Code blocks render with language label, a copy button, and no horizontal page scroll; long
   lines scroll inside the block.
5. `Callout` supports three variants with an icon and a text label (not colour alone).
6. `prefers-reduced-motion` disables TOC scroll animation; the TOC is keyboard operable and
   marks the current heading with `aria-current="true"`.
7. Metadata: each page sets `title` and `description` from content; lessons set Open Graph
   `title`/`description`.
8. Reading time on the page is computed from the body, not the frontmatter `minutes` field; the
   two may differ and the page shows the computed value.

### 6. Acceptance criteria
- [ ] `/learn` renders 1 module card for the sample content, ordered by `order`, with correct lesson count and total minutes.
- [ ] `/learn/01-foundations` lists 2 lessons in order and links the first one from "Start".
- [ ] `/learn/does-not-exist` returns 404.
- [ ] `/learn/01-foundations/does-not-exist` returns 404.
- [ ] `extractToc` returns headings in document order, ignores `#` and `####`, and dedupes repeated titles to `x`, `x-2`.
- [ ] `readingTimeMinutes` returns 1 for 1 word, 1 for 200 words, 2 for 201 words, and 5 for 1000 words.
- [ ] The lesson page contains a `<nav aria-label="On this page">` with one link per h2/h3.
- [ ] Keyboard: `Tab` reaches skip-link → header → TOC links → body links; focus is always visible.
- [ ] At 360 px width, `document.documentElement.scrollWidth === clientWidth`.
- [ ] With `prefers-reduced-motion: reduce`, no smooth scroll occurs (assert `scroll-behavior` is `auto`).
- [ ] `pnpm test:e2e` covers `/learn`, module page, lesson page, 404, and the copy button.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass.

### 7. Constraints
- May use: `next-mdx-remote`, `shiki`, existing UI primitives, Tailwind tokens.
- Must not: add a database call, add a client-side router library, use `dangerouslySetInnerHTML`
  with content-derived HTML outside the MDX compiler, add a component library.
- Must not edit `content/` (content is SDL-002/SDL-011) or `src/domain/content/**`.
- MDX components live in one map (`src/components/content/mdx.tsx`); no inline component
  definitions in pages.

### 8. Out of scope
- Lesson completion, streaks, progress (SDL-005).
- Challenges, canvas, scoring.
- Search, filters, bookmarks, dark mode, comments, share buttons.

### 9. How to verify
```bash
pnpm build && pnpm start
curl -s localhost:3000/learn | grep -c "Foundations"
curl -s -o /dev/null -w "%{http_code}\n" localhost:3000/learn/nope   # 404
pnpm test tests/unit/reading-time.test.ts tests/unit/toc.test.ts
pnpm test:e2e -- learn
```
Manual: resize to 360 px, confirm no horizontal scroll; enable reduced motion and confirm the TOC
jumps instead of scrolling.

---

## B. AGENT LIST (6 total)

| # | Agent | Role | May write to | Must not |
|---|---|---|---|---|
| 1 | Orchestrator | Coordinates, gates | nothing | write code |
| 2 | Planner | Task split | nothing | write code |
| 3 | UI/UX | Reader and browse spec, design QA | `docs/design/` | source, tests |
| 4 | Dev (web) | Routes and components | `src/app/`, `src/components/`, `src/lib/content/` | `src/domain/`, `content/`, `tests/` |
| 5 | Tester | Tests | `tests/` | source |
| 6 | Reviewer | Review | nothing | edit code |

Why: the reader is the most-read surface in the product, so a design spec and independent design
QA are worth one extra agent. One Dev is enough; the routes share the MDX component map.

## C. COORDINATION WORKFLOW

```
Orchestrator → Planner → UI/UX (docs/design/learn.md) → Orchestrator accepts spec
   → Dev (routes + components) → Tester → UI/UX design QA → Reviewer → Orchestrator A.9
```
No Dev work before the design spec is accepted. Max 3 rounds; design QA findings count toward
the cap.

## D. CODE STANDARDS

- Server components by default; `"use client"` only for TOC scroll-spy and the copy button.
- Typography from one `prose` wrapper; no per-page font classes.
- No `dangerouslySetInnerHTML` on content text; MDX compiles to components.
- Images (if any) use `next/image` with explicit width/height.
- Headings keep a logical order; never skip from h2 to h4.
- Colour is never the only signal for a Callout variant.
- Files ≤ 300 lines; no `any`.
- Must pass: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`.

## E. HANDOFF CONTRACT

Standard block. Evidence: unit test output, e2e output, a 360 px screenshot path, and the
`curl` 404 check.

## F. SYSTEM PROMPTS

**Orchestrator**
```
You are the Orchestrator for SDL-004. You coordinate; you never write code.
Order: Planner → UI/UX → accept the spec → Dev → Tester → UI/UX design QA → Reviewer.
Blocker: horizontal scroll at 360 px, TOC not keyboard operable, a 404 route returning 200,
colour-only state, content/ or src/domain/ edited by the web Dev.
Max 3 rounds. Report per A.6 with real evidence and screenshot paths.
```

**Planner**
```
You are the Planner for SDL-004. Read only.
Tasks: pure helpers (reading time, TOC); MDX component map; browse page; module page; lesson
reader; TOC client component; metadata; tests.
Risks: MDX/RSC version mismatch, shiki bundle size in the server bundle, scroll-spy jitter,
TOC slug mismatch with heading ids, Tailwind typography conflicts with tokens.
Return tasks and the Handoff block.
```

**UI/UX**
```
You are the UI/UX designer for SDL-004. Write only docs/design/learn.md.
Specify: module card (default/hover/focus), module page, lesson reader at 360/768/1280 px, the
sticky TOC behaviour, Callout variants with icon + label, code block chrome (language label, copy
button states), prev/next, empty state for a module with no lessons, and 404 copy.
Define keyboard order and focus behaviour. Map each decision to an A.6 criterion.
Reuse SDL-001 tokens; add no visual system. Run design QA after implementation and report
mismatches with file/line and screenshots.
```

**Dev (web)**
```
You are the web Dev for SDL-004. You write src/app/, src/components/, src/lib/content/.
Read content through loadCurriculum(); never read files directly. Implement the spec exactly; if
it is ambiguous, return BLOCKED.
Put every MDX component in one map. Keep the TOC and copy button as the only client components.
Do not touch content/, src/domain/, or tests/. Do not add dependencies beyond A.7.
Run lint, typecheck, test, e2e, build and paste real output.
```

**Tester**
```
You are the Tester for SDL-004. Write only in tests/.
Cover every A.6 criterion: ordering, counts, 404s, TOC extraction and dedupe, reading time
boundaries, nav landmark, keyboard path, 360 px no-scroll, reduced motion, copy button.
No skipped tests; no snapshot-only assertions for behaviour. Report real output including failures.
```

**Reviewer**
```
You are the Reviewer for SDL-004. Read only.
Check A.6, A.7, D, A.8, write permissions, and the design QA result.
Blocker: 404 route returning 200, horizontal scroll at 360 px, colour-only signal, direct file
reads outside the loader, missing design QA.
Return DONE or NEEDS_REVISION with file/line findings.
```

## G. FINAL OUTPUT

Status, A.6 table with evidence, file list, screenshots at three widths, and two points for a
human: whether the reader typography is good enough to compete with a blog, and whether the
sample lesson length matches the 8-minute target.
