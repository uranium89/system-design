# SDL-012 Share a read-only design link

> **Assumptions:** sharing is opt-in per attempt, revocable, and exposes the diagram plus the
> score only — never the user's identity or notes beyond what the owner chose to show.
> **Phase:** 3 · **Milestone:** M3 · **Depends on:** SDL-007

## A. STORY

### 1. Goal
As a learner, I want to send a link to my design, so that a mentor or teammate can review it
without an account and without being able to edit it.

### 2. Background
The mentor persona has no path into the product today. A read-only link is the cheapest way to
serve it and it doubles as a growth loop: every shared link is a public sample of the product.
Security matters here because a link bypasses authentication.

### 3. Technical context
- Next.js App Router public route, Drizzle, `next/og` for the preview image.
- Target tree:

```
src/db/schema.ts                  # + design_shares
src/db/migrations/0005_shares.sql
src/db/repositories/shares.ts
src/app/(public)/s/[token]/page.tsx
src/app/(public)/s/[token]/opengraph-image.tsx
src/components/canvas/read-only-canvas.tsx
src/app/challenges/actions.ts     # + createShare, revokeShare
src/components/feedback/share-dialog.tsx
docs/design/share.md
tests/unit/share-token.test.ts
tests/e2e/share.spec.ts
```

### 4. API / interface contract
```ts
// src/domain/share/token.ts (pure)
export function newShareToken(): string;        // 32 random bytes, base64url, 43 chars
export function isValidShareToken(s: string): boolean; // /^[A-Za-z0-9_-]{43}$/

// src/db/repositories/shares.ts
export interface ShareRow { id: string; attemptId: string; token: string; createdAt: string; revokedAt: string | null }
export async function createShare(attemptId: string): Promise<ShareRow>;      // idempotent per attempt
export async function findActiveShare(token: string): Promise<ShareRow | null>; // null when revoked or missing
export async function revokeShare(attemptId: string): Promise<void>;          // sets revoked_at, keeps the row

// server actions
export async function createShareLink(input: { attemptId: string }):
  Promise<{ ok: true; url: string } | { ok: false; error: "unauthenticated" | "forbidden" | "not_scored" }>;
export async function revokeShareLink(input: { attemptId: string }):
  Promise<{ ok: true } | { ok: false; error: string }>;
```
Table: `design_shares(id uuid pk, attempt_id uuid fk cascade unique, token text unique not null,
created_at, revoked_at timestamptz)`.

### 5. Requirements
1. The report page has a "Share" action that creates a link and shows it with a copy button; only
   scored attempts can be shared (`not_scored` otherwise).
2. `/s/[token]` renders without a session: the design as a read-only canvas (pan/zoom only, no
   palette, no editing), the score total and band, the challenge title, and the check list.
3. The public page shows no user name, email, avatar, or user id.
4. A revoked or unknown token returns 404 (identical response for both, no existence leak).
5. `opengraph-image.tsx` renders a 1200×630 image with the challenge title, score, and band; it
   must not include personal data.
6. The owner can revoke from the report page; the dialog shows the current state (shared / not
   shared) and the revoke confirmation.
7. Share creation is idempotent: a second click returns the existing active link.
8. The public page is `noindex` (`robots: noindex, nofollow`) but still previewable by link.

### 6. Acceptance criteria
- [ ] `newShareToken()` returns 43 characters matching the pattern; 1000 calls produce 1000 distinct values.
- [ ] `isValidShareToken("x")` is false; a 43-char token is true; a token with `+` or `/` is false.
- [ ] Sharing an unscored attempt returns `not_scored` and writes no row.
- [ ] Sharing twice returns the same URL and one `design_shares` row.
- [ ] Signed-out `GET /s/<valid>` returns 200 and contains the challenge title and score.
- [ ] The public page HTML contains no user email, name, or id (asserted by a string scan in e2e).
- [ ] The public page has no palette, no "Submit", and no editable node (asserted by role/label queries).
- [ ] After revoke, `GET /s/<token>` returns 404; an unknown token also returns 404 with the same body shape.
- [ ] `opengraph-image` responds 200 with `content-type: image/png` and a 1200×630 size.
- [ ] The page sets `robots: noindex`.
- [ ] e2e: submit → share → open in a fresh context without cookies → see design → revoke → 404.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass.

### 7. Constraints
- May use: `node:crypto`, Drizzle, `next/og`, React Flow in read-only mode.
- Must not: expose a numeric id or a guessable token, allow editing, allow comments, list public
  designs, add a social feed, or send email.
- The public route must not call `requireUser()` or read the session.
- The share payload is built from an explicit allow-list of fields; never spread an attempt row.

### 8. Out of scope
- Comments, reactions, public gallery, embed widget.
- Expiring links, password-protected links, per-view analytics.
- Forking a shared design into your own attempt.

### 9. How to verify
```bash
pnpm test tests/unit/share-token.test.ts
pnpm test:e2e -- share
curl -s -o /dev/null -w "%{http_code}\n" "localhost:3000/s/$(node -e 'console.log(require("crypto").randomBytes(32).toString("base64url"))')"  # 404
```

---

## B. AGENT LIST (7 total)

| # | Agent | Role | May write to | Must not |
|---|---|---|---|---|
| 1 | Orchestrator | Coordinates, gates | nothing | write code |
| 2 | Planner | Task split | nothing | write code |
| 3 | UI/UX | Share dialog + public page spec, design QA | `docs/design/` | source, tests |
| 4 | Dev (full stack) | `src/db/**`, `src/domain/share/**`, `src/app/(public)/**`, `src/components/**` | those paths | tests |
| 5 | Tester | Tests | `tests/` | source |
| 6 | Reviewer | Review | nothing | edit code |
| 7 | Security | Public-route audit | nothing | edit code |

Why Security: this story adds an unauthenticated route to user content, the highest-risk change in
the backlog. **Total: 7.**

## C. COORDINATION WORKFLOW

```
Orchestrator → Planner → UI/UX → accept spec → Dev(data + token + route) → Tester
   → Security → Reviewer → UI/UX design QA → A.9
```
Security runs before the Reviewer; a Security Blocker halts the handoff. Max 3 rounds.

## D. CODE STANDARDS

- Public payloads are built field by field from an allow-list.
- Tokens come from `crypto.randomBytes(32)`; never `Math.random`, never a counter.
- 404 for both revoked and unknown; no timing or body difference that reveals existence.
- The public route is a server component; no client data fetching.
- Files ≤ 300 lines; no `any`.
- Must pass: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`.

## E. HANDOFF CONTRACT

Standard block. Evidence: token distribution test, the signed-out e2e run, the HTML scan for PII,
the 404 responses, and the OG image size.

## F. SYSTEM PROMPTS

**Orchestrator**
```
You are the Orchestrator for SDL-012. You coordinate; you never write code.
Order: Planner → UI/UX → accept spec → Dev → Tester → Security → Reviewer → UI/UX design QA.
Blocker: guessable token, PII in the public payload, editing possible on the public page, a
difference between revoked and unknown responses, session dependency on the public route.
Max 3 rounds. Report per A.6 with real evidence.
```

**Planner**
```
You are the Planner for SDL-012. Read only.
Tasks: token helper; shares table + repository; share/revoke actions; public page; read-only canvas;
OG image; share dialog; e2e.
Risks: token entropy, PII leaking through a spread, React Flow read-only mode still editable,
caching a revoked share at the CDN, OG image build cost.
Return tasks and the Handoff block.
```

**UI/UX**
```
You are the UI/UX designer for SDL-012. Write only docs/design/share.md.
Specify: the share dialog (not shared, shared with copy, copying, copied, error, revoke confirm),
the public page (header, read-only canvas, score and band, check list, footer), empty/error states,
360/768/1280 px, keyboard order, and the OG image composition.
Map decisions to A.6. Run design QA after implementation.
```

**Dev (full stack)**
```
You are the Dev for SDL-012. You write the schema, repository, token helper, public route, read-only
canvas, OG image, and share dialog.
Build the public payload from an allow-list. Use crypto.randomBytes(32). Make the public route
session-free and cache-safe (revalidate 0 for the share page so a revoke takes effect).
Do not touch tests. Run lint, typecheck, test, e2e, build and paste output.
```

**Tester**
```
You are the Tester for SDL-012. Write only in tests/.
Cover every A.6 case, especially: 1000 unique tokens, unscored attempt, idempotent share, signed-out
200, PII scan of the HTML, no editable control on the public page, revoked and unknown both 404 with
the same shape, OG image content type and dimensions, noindex.
No skipped tests. Report real output including failures.
```

**Security**
```
You are the Security reviewer for SDL-012. Read only.
Check: token entropy and format, enumeration, PII in payload and OG image, editing on the public
page, cache headers allowing a revoked share to stay visible, XSS through node labels rendered
publicly, rate limiting on share creation.
Each finding: location, exploitation scenario, severity, remediation. Return NEEDS_REVISION for any
Blocker and tell the Orchestrator to halt.
```

**Reviewer**
```
You are the Reviewer for SDL-012. Read only.
Check A.6, A.7, D, A.8, write permissions, Security resolution, design QA.
Blocker: any Security Blocker open, PII exposure, editable public design, cached revoked share.
Return DONE or NEEDS_REVISION with file/line findings.
```

## G. FINAL OUTPUT

Status, A.6 table with evidence, changed files, the Security verdict, and two points for a human:
whether public sharing should require a scored attempt only, and whether links should expire by
default.
