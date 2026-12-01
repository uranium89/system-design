# System Design Lab — Product Brief

Status: draft v1 · Owner: Product Owner · Last updated: 2026-12-01

## 1. One-liner

A practice gym for system design: short lessons, real design challenges on a canvas, and
deterministic feedback that tells you exactly which architectural decisions you missed.

## 2. Problem

Developers learn system design from static articles, videos, and interview-prep lists. Three
things break down:

1. **No feedback loop.** You read "use a cache here" and move on. Nothing tells you whether
   *your* design is missing a cache, has a single point of failure, or picked the wrong
   consistency model.
2. **No structure.** Material is scattered across blogs. There is no ordered path from
   "load balancing" to "consensus", and no way to see which areas you are weak in.
3. **No practice surface.** Interview prep is talking out loud. Real practice needs a place to
   draw a design, iterate on it, and compare it against a rubric.

The result: people can recite architecture vocabulary but cannot defend a design under
constraints.

## 3. Who it is for

| Persona | Situation | What they need | Success looks like |
|---|---|---|---|
| **Interview candidate** (primary) | 1–3 months before a system design interview, mid-level to senior | Ordered curriculum, timed practice, rubric feedback, readiness signal | Completes 10+ challenges with improving scores |
| **Working engineer** (primary) | Wants breadth beyond their current service | Bite-sized lessons, real case studies, no fluff | Fills a named competency gap in a few sittings |
| **Mentor / team lead** (secondary) | Onboards juniors, runs internal design reviews | Assignable challenges, shareable designs | Reviews a teammate's design link and comments |
| **Content contributor** (secondary) | Wants to add a lesson or challenge | A validated, reviewable content format | Adds content through a PR that passes CI |

Non-users for v1: non-technical learners, university course administration, teams needing
graded cohorts.

## 4. Jobs to be done

- When I have an interview in six weeks, I want a plan that covers every topic, so I don't
  discover a gap in the room.
- When I read about a technique, I want to apply it immediately, so it sticks.
- When I finish a design, I want to know what is wrong with it, so my next attempt is better.
- When I pick a topic, I want to see how weak I am in it, so I spend time where it matters.

## 5. Value proposition

**Learn → practice → get scored → see mastery.** The loop is the product. Three things make it
different from reading a blog:

1. **A real design canvas.** Components, edges, labels, and annotations — the artifact you
   would actually draw in an interview.
2. **Deterministic, explainable scoring.** Rule-based checks against a per-challenge rubric.
   Every point is traceable to a check ("no read replica behind a read-heavy endpoint"). No
   black-box grade.
3. **Competency-level mastery.** Progress is tracked per competency (scalability, storage,
   caching, consistency, messaging, reliability, security), not per page view.

Deliberately *not* a differentiator in v1: AI chat tutoring, video, certificates, multiplayer.

## 6. The practice loop (product behaviour)

1. Pick a challenge ("Design a URL shortener at 10k writes/s").
2. Read the brief: functional requirements, non-functional targets, constraints, rubric
   preview.
3. Draw the design on the canvas: services, databases, caches, queues, clients, edges.
4. Submit. The scorer runs the rubric and returns a score with per-check results.
5. Read the feedback, edit, resubmit. Attempts are kept.
6. Mastery for the challenge's competencies updates; the dashboard shows the weakest areas.

## 7. MVP scope (MoSCoW)

**Must**
- Curriculum model and validated content pipeline (MDX lessons + JSON challenge definitions)
- Browse modules, read lessons, track completion
- Auth (GitHub), user profile, persisted progress
- Challenge catalog and brief pages
- Design canvas with save/load per attempt
- Rule-based scoring engine with per-check explanations
- Feedback report and retry
- Mastery per competency + dashboard

**Should**
- Shareable read-only design link
- Contributor authoring pipeline with CI validation
- Seeded content: 12 modules, ~40 lessons, 12 challenges

**Could**
- Timed practice mode with a countdown
- Design diff between two attempts
- Comments on a shared design
- Public challenge gallery

**Won't (v1)**
- AI/LLM grading or chat tutor
- Live load simulation or chaos experiments
- Multiplayer real-time collaboration
- Payments, certificates, org administration
- Native mobile app

## 8. Success metrics

Targets below are **goals set for the first 90 days after public launch**, not measurements.

| Type | Metric | Target |
|---|---|---|
| North star | Weekly practitioners who submit ≥1 scored challenge | 250 |
| Activation | New user completes 1 lesson **and** 1 scored challenge in week 1 | ≥ 35% |
| Engagement | Median challenges submitted per active user per month | ≥ 3 |
| Learning | Share of users whose 2nd attempt on the same challenge scores higher | ≥ 60% |
| Content | Challenges with at least 5 attempts | ≥ 8 of 12 |
| Retention | Week-4 return rate of activated users | ≥ 25% |
| Quality | Scorer disagreement reports per 100 submissions | < 3 |

Instrumentation for these is a v1.1 story; v1 ships the events, not the dashboard.

## 9. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Rule-based scoring feels arbitrary or gameable | Kills trust in the core loop | Rubric shown before submission; every point traceable to a check; "disagree" feedback button; rubric reviewed by 2 engineers before a challenge ships |
| Content is expensive to produce | Slow launch | Ship 12 challenges first; contributor pipeline in v1.1; content is data, not code |
| Canvas UX is heavy to build and easy to get wrong | Blocks the practice loop | React Flow, not a custom canvas; no free-form drawing in v1 |
| Scope creep toward "another course platform" | No differentiator | Won't-list is explicit; every story maps to a competency or the loop |
| Low differentiation from free blogs | Weak acquisition | The scored practice loop, not the lessons, is the pitch |

## 10. Open questions (need a human decision)

1. Is the audience interview-focused or on-the-job-focused? The brief assumes interview-first;
   on-the-job changes the challenge style (incident, migration, cost).
2. Free, freemium, or paid? v1 has no billing; if paid is planned, auth and content gating
   should be designed now, not retrofitted.
3. Does the team want AI grading in v1.1 or is deterministic-only the long-term position?
4. Who owns content review? A rubric is only as good as its reviewer.

## 11. Assumptions made for these stories

- Solo/small team building with AI agents; Vercel + Neon are acceptable managed services.
- English UI only for v1.
- No payments, no email delivery beyond auth.
- Content lives in the repo as files (MDX/JSON), not in a CMS.
