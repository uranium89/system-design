# Backlog

Twelve stories, each a GitHub issue and a full agent-coding-story in `docs/agent-stories/`.
Priority is dependency order; RICE is the tie-breaker when two independent stories compete for
the same slot.

## Epics

| Epic | Outcome | Stories |
|---|---|---|
| E1 Platform | A deployable, tested, releasable app shell | SDL-001 |
| E2 Content | Curriculum exists, is valid, and can be read | SDL-002, SDL-004, SDL-011 |
| E3 Identity & progress | The app remembers you and what you learned | SDL-003, SDL-005 |
| E4 Practice | Design, score, improve | SDL-006, SDL-007, SDL-008, SDL-009 |
| E5 Mastery | You can see where you stand | SDL-010 |
| E6 Reach | Designs and content travel beyond the author | SDL-012 |

## Story list

RICE inputs are estimates: Reach = users touched per quarter (of ~1,000 target), Impact
(3 massive / 2 high / 1 medium), Confidence, Effort in person-weeks.

| # | Story | Epic | MoSCoW | Reach | Impact | Conf. | Effort | RICE | Depends on |
|---|---|---|---|---|---|---|---|---|---|
| SDL-001 | Scaffold the app foundation | E1 | Must | 1000 | 3 | 1.0 | 2.0 | 1500 | — |
| SDL-002 | Build the curriculum content model and loader | E2 | Must | 1000 | 3 | 1.0 | 2.0 | 1500 | 001 |
| SDL-003 | Add authentication and user profile | E3 | Must | 900 | 2 | 1.0 | 1.5 | 1200 | 001 |
| SDL-004 | Browse the curriculum and read lessons | E2 | Must | 1000 | 3 | 0.9 | 2.0 | 1350 | 002, 003 |
| SDL-005 | Track lesson progress and streak | E3 | Must | 800 | 2 | 0.8 | 2.0 | 640 | 003, 004 |
| SDL-006 | Browse challenges and open a challenge brief | E4 | Must | 900 | 2 | 0.9 | 1.5 | 1080 | 002, 004 |
| SDL-007 | Build the design canvas editor | E4 | Must | 900 | 3 | 0.8 | 4.0 | 540 | 003, 006 |
| SDL-008 | Build the rule-based design scoring engine | E4 | Must | 900 | 3 | 0.7 | 3.0 | 630 | 002 |
| SDL-009 | Submit a design and show the feedback report | E4 | Must | 850 | 3 | 0.8 | 2.0 | 1020 | 005, 007, 008 |
| SDL-010 | Show mastery dashboard and readiness | E5 | Should | 700 | 2 | 0.8 | 1.5 | 747 | 005, 009 |
| SDL-011 | Add the content authoring and review pipeline | E2 | Should | 50 | 3 | 0.8 | 2.0 | 60 | 002, 008 |
| SDL-012 | Share a read-only design link | E6 | Could | 300 | 1 | 0.9 | 1.0 | 270 | 007 |

## Why this order

1. **SDL-001 and SDL-002 first.** Nothing else is reviewable without a green pipeline and a
   content contract. Both are cheap and unblock four stories each.
2. **SDL-003 before SDL-004.** Lessons can be read anonymously, but completion needs identity.
   Building auth once, before any user-facing page, avoids retrofitting every page.
3. **SDL-008 before SDL-007.** The scorer is the risky part: if the graph model cannot express
   the rubric checks, the canvas design changes. Prove the model on paper and in tests before
   building the editor on top of it.
4. **SDL-009 last in Phase 2** because it is the only story that touches all three layers
   (canvas graph, scorer, progress) and must integrate them.
5. **SDL-011 is low RICE but strategically required** to keep content cheap. It is `Should`,
   not `Must`, because v1 can ship 12 hand-written challenges.

## Not in the backlog (deliberately)

LLM grading, load simulation, multiplayer, billing, mobile, i18n, certificates, video. See
`roadmap.md` Phase 4 for the decision each one needs first.
