# Progress and streak

## Lesson completion

- One row per `(user_id, lesson_id)` in `lesson_progress`. Completing is an insert with
  `on conflict do nothing`, so `completed_at` never moves; unmarking deletes the row.
- The toggle is optimistic: the button flips immediately, and reverts with a visible error if the
  server action fails. Anonymous users see a sign-in link instead.
- Every write is server-authoritative and checks that the lesson exists in the curriculum before
  touching the database.

## Module progress

`summarizeModuleProgress` returns `total`, `completed`, `percent` (floor) and `isComplete`
(`completed === total && total > 0`). The bar pairs width with a text value, never colour alone.

## Streak

A streak counts consecutive UTC dates. It stays current when the last completion was today or
yesterday, and breaks only after a full missed day. `longest` is the longest run in the loaded
window (400 rows). Duplicates and invalid dates are ignored. Per-user timezones are a documented
limitation: everything is UTC.
