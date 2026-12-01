# SDL-003 Add authentication and user profile

> **Assumptions:** GitHub-only sign-in for v1 (ADR-003). Sessions are database-backed so progress
> survives a cookie reset. No email sending in this story.
> **Phase:** 1 · **Milestone:** M1 · **Depends on:** SDL-001

## A. STORY

### 1. Goal
As a learner, I want to sign in with GitHub and keep a small profile, so that my progress,
attempts, and scores belong to me and follow me across devices.

### 2. Background
Every later story writes user-scoped data: lesson completion (SDL-005), attempts (SDL-006),
scores (SDL-009). Auth must land before the first user-facing page so no route is retrofitted
with identity later. The profile stores the two facts that personalise the product: why the user
is here and how much time they can give per week.

### 3. Technical context
- Auth.js v5 (`next-auth@beta`) with `@auth/drizzle-adapter`, GitHub provider.
- Drizzle ORM + drizzle-kit migrations against Postgres.
- Target tree:

```
src/db/schema.ts                 # auth tables + profiles
src/db/client.ts                 # singleton pool
src/db/migrations/0001_auth.sql
src/auth.ts                      # NextAuth config export { handlers, auth, signIn, signOut }
src/app/api/auth/[...nextauth]/route.ts
src/app/(auth)/signin/page.tsx
src/app/settings/page.tsx
src/app/settings/profile-form.tsx
src/lib/auth/session.ts          # getCurrentUser(), requireUser()
src/lib/auth/callback.ts         # safe callback URL check
tests/unit/callback.test.ts
tests/e2e/auth.spec.ts
```

- Reference for style: `src/app/layout.tsx` from SDL-001.

### 4. API / interface contract
```ts
// src/lib/auth/session.ts
export interface CurrentUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  profile: {
    displayName: string;
    targetRole: "interview" | "growth" | "curious";
    weeklyGoalMinutes: number; // 15..600
  };
}
export async function getCurrentUser(): Promise<CurrentUser | null>;
export async function requireUser(callbackUrl?: string): Promise<CurrentUser>;
// requireUser redirects to /signin?callbackUrl=<encoded> when unauthenticated.

// src/lib/auth/callback.ts
export function safeCallbackUrl(raw: unknown): string;
// Returns "/dashboard" for anything that is not a same-origin relative path.
```

Database (Drizzle, `snake_case` columns):
```
users(id uuid pk, name text, email text unique not null, email_verified timestamptz,
      image text, created_at, updated_at)
accounts(...adapter columns, user_id fk cascade)
sessions(session_token pk, user_id fk cascade, expires)
verification_tokens(identifier, token, expires, pk(identifier, token))
profiles(user_id uuid pk fk cascade, display_name text not null, target_role text not null
         default 'interview', weekly_goal_minutes int not null default 60, created_at, updated_at)
```
`profiles` is created in the same migration with a row inserted on first sign-in (not by a DB
trigger).

### 5. Requirements
1. `GET /signin` shows a single "Continue with GitHub" button and a short explanation of what
   the account is used for.
2. Completing OAuth creates `users` + `profiles` rows on first sign-in and a `sessions` row on
   every sign-in; signing out deletes the session row.
3. `requireUser()` redirects unauthenticated users to `/signin?callbackUrl=<current path>`; the
   callback is honoured only when `safeCallbackUrl` accepts it.
4. `/settings` is protected and lets the user edit `displayName`, `targetRole`, and
   `weeklyGoalMinutes` (15–600, step 15). Saving validates on the server, not only in the browser.
5. The header shows the avatar and a menu with "Settings" and "Sign out" when signed in, and a
   "Sign in" link when not.
6. `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `DATABASE_URL` are required in
   production; missing values fail the build with a named variable, never a stack trace with
   values.
7. Sessions use `httpOnly`, `sameSite=lax`, `secure` in production cookies.

### 6. Acceptance criteria
- [ ] Unauthenticated `GET /settings` returns a redirect to `/signin?callbackUrl=%2Fsettings`.
- [ ] `safeCallbackUrl("https://evil.example")` returns `/dashboard`; `safeCallbackUrl("//evil.example")` returns `/dashboard`; `safeCallbackUrl("/learn/01")` returns `/learn/01`.
- [ ] After sign-in, `profiles` has exactly one row for the user, with `target_role = 'interview'` and `weekly_goal_minutes = 60`.
- [ ] Signing out removes the row from `sessions` and the next `/settings` request redirects.
- [ ] Submitting `weeklyGoalMinutes = 10` shows a field error and writes nothing to the database.
- [ ] Submitting a 120-character `displayName` is rejected with a message naming the limit.
- [ ] A second sign-in does not create a second `profiles` row.
- [ ] `tests/e2e/auth.spec.ts` covers: signed-out header, redirect on protected route, sign-in with a mocked provider, profile edit persists after reload, sign-out.
- [ ] No session token, `AUTH_SECRET`, or provider secret appears in any URL, log, or HTML.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass.

### 7. Constraints
- May use: `next-auth@beta`, `@auth/drizzle-adapter`, `drizzle-orm`, `drizzle-kit`, `postgres`,
  `zod`, existing UI primitives.
- Must not: add a password provider, send email, add a role/permission system, add billing
  fields, or write to `src/domain/`.
- The auth tables must match the Drizzle adapter's expected shape exactly; do not rename adapter
  columns.
- Migrations are generated with `drizzle-kit generate` and committed; never hand-edit a table.

### 8. Out of scope
- Google/email providers, account deletion, data export.
- Avatars upload, notification preferences, teams/organisations.
- Any change to the curriculum pages.

### 9. How to verify
```bash
pnpm db:migrate
pnpm test tests/unit/callback.test.ts
pnpm test:e2e -- auth
# manual
pnpm dev   # visit /settings signed out → expect /signin?callbackUrl=%2Fsettings
```
Manual DB check: `select count(*) from profiles where user_id = '<id>';` after two sign-ins → 1.

---

## B. AGENT LIST (8 total)

| # | Agent | Role | May write to | Must not |
|---|---|---|---|---|
| 1 | Orchestrator | Coordinates, gates | nothing | write code |
| 2 | Planner | Task split, risk list | nothing | write code |
| 3 | Dev (data) | `src/db/**` | `src/db/` | `src/app/`, `src/auth.ts`, tests |
| 4 | Dev (web) | `src/auth.ts`, `src/app/**`, `src/lib/auth/**` | those paths | `src/db/` schema, tests |
| 5 | UI/UX | Sign-in and settings spec | `docs/design/` | source, tests |
| 6 | Tester | Tests | `tests/` | source |
| 7 | Security | Auth review | nothing | edit code |
| 8 | Reviewer | Final review | nothing | edit code |

Why: auth touches security and two layers with a hard boundary (schema vs. routes). A separate
Security reviewer is required by the standards whenever auth is involved.

## C. COORDINATION WORKFLOW

```
Orchestrator → Planner → UI/UX (signin + settings spec) → Dev(data: schema+migration)
   → Dev(web: auth config, session helpers, pages) → Tester → Security → Reviewer
   → UI/UX design QA → Orchestrator A.9
```
Rules: no route work before the migration applies cleanly on an empty database; Security runs
after tests and before the Reviewer; a Security Blocker halts handoff to the human. Max 3 rounds.

## D. CODE STANDARDS

- Server actions validate input with zod on the server; never trust the client.
- Never log a session, token, or secret. Error messages name the field, not the value.
- Cookies: `httpOnly`, `sameSite=lax`, `secure` in production, no custom session encoding.
- All database access through `src/db`; no raw SQL in components.
- Redirects use `safeCallbackUrl`; never `redirect(params.callbackUrl)` directly.
- Files ≤ 300 lines; no `any`; no `@ts-ignore`.
- Commits: `feat(auth): ...`.
- Must pass: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

## E. HANDOFF CONTRACT

Standard block. Evidence must include: migration output on an empty database, the e2e run, and
the two `safeCallbackUrl` unit results.

## F. SYSTEM PROMPTS

**Orchestrator**
```
You are the Orchestrator for SDL-003 (auth). You coordinate; you never write code.
Order: Planner → UI/UX → Dev(data) → Dev(web) → Tester → Security → Reviewer → UI/UX design QA.
Gate: migration applies on an empty database before any route work.
Blocker: open redirect via callbackUrl, secret in a log or URL, profile row duplicated on second
sign-in, adapter columns renamed.
Security findings are not negotiable by the Dev; escalate a disputed one to a human.
Max 3 rounds. Report per A.6 with real evidence.
```

**Planner**
```
You are the Planner for SDL-003. Read only.
Split into: schema + migration; auth config + session helpers; sign-in page; settings page +
server action; header state; e2e harness for a mocked provider.
Risks: Auth.js v5 beta API drift, adapter column names, e2e auth without real GitHub, open
redirect, duplicate profile creation on concurrent first sign-in.
Return tasks with goal, files, criteria, agent, dependencies, and the Handoff block.
```

**UI/UX**
```
You are the UI/UX designer for SDL-003. Write only docs/design/auth.md.
Specify: the sign-in page (states: idle, redirecting, provider error), the settings form (default,
saving, saved, validation error, server error), the header signed-in/signed-out states, copy for
each, keyboard order, focus after save, and layout at 360/768/1280 px.
Tie each decision to an A.6 criterion. Reuse SDL-001 primitives and tokens.
After implementation, run design QA; do not approve work you implemented.
```

**Dev (data)**
```
You are the data Dev for SDL-003. You write only in src/db/.
Define users, accounts, sessions, verification_tokens exactly as the Drizzle adapter expects, plus
profiles per A.4. Generate the migration with drizzle-kit; commit it. Add a repository function
ensureProfile(userId, defaults) that is idempotent under a unique constraint (use ON CONFLICT DO
NOTHING) so concurrent first sign-ins cannot duplicate.
Do not touch src/app, src/auth.ts, or tests. Run the migration on an empty database and paste output.
```

**Dev (web)**
```
You are the web Dev for SDL-003. You write src/auth.ts, src/app/**, src/lib/auth/**.
Implement A.4 and A.5. Call the data repository; do not write SQL in routes. Use safeCallbackUrl
for every redirect. Build the settings form as a server action with zod validation.
Do not change src/db/**. If the repository API is missing something, return BLOCKED.
Run lint, typecheck, test, build and paste real output.
```

**Tester**
```
You are the Tester for SDL-003. Write only in tests/.
Cover every A.6 criterion, including: open-redirect cases, duplicate profile on second sign-in,
invalid goal values, long display name, signed-out redirect with the right encoded callbackUrl,
sign-out clearing the session row.
Mock the OAuth provider at the network boundary only; do not mock the database.
Report real output including failures.
```

**Security**
```
You are the Security reviewer for SDL-003. Read only; never edit.
Check: open redirect, CSRF on the settings action, session fixation, cookie flags, secret
handling, error messages leaking values, unbounded input, adapter misuse.
Each finding: location, exploitation scenario, severity, remediation. Return NEEDS_REVISION for
any Blocker and tell the Orchestrator to halt.
```

**Reviewer**
```
You are the Reviewer for SDL-003. Read only.
Check A.6, A.7, D, A.8, write permissions, and that Security's findings are resolved.
Blocker: any Security Blocker open, unvalidated server input, raw SQL in a component.
Return DONE or NEEDS_REVISION with file/line findings.
```

## G. FINAL OUTPUT

Status, A.6 table with evidence, changed files, the Security verdict with each finding and its
resolution, and two points for a human: whether GitHub-only sign-in is acceptable at launch, and
whether the profile fields are the right three to collect.
