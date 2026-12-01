# Challenges

## Catalog

- Cards show title, difficulty, estimated minutes, competency tags and attempt state.
- Filters live in the URL (`?difficulty=core&competency=storage&competency=api`) so the view is
  shareable and the back button works. Competency filters are AND: a challenge must cover every
  selected competency.
- Anonymous users see no attempt state. Signed-in users see Not started, In progress (an open
  draft) or Submitted.

## Brief

The brief is shown before drawing, including the rubric. That is deliberate: a score is only fair
if the learner can predict it. Requirements, numeric targets and constraints are separate lists,
and the rubric prints each check's points and the total, which must be 100.

## Attempts

- One open draft per `(user_id, challenge_id)`, enforced by a partial unique index.
- `startAttempt` returns the existing draft when there is one; a concurrent second call loses the
  insert and reads the winner.
- The rubric version is copied onto the attempt at creation, so a later content change cannot
  silently rescore an old attempt.
