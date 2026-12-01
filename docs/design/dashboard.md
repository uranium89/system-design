# Dashboard

## Formula (fixed)

- `bestScore(c)` = max total across the user's attempts on challenges that include `c`.
- `attempted(c)` = distinct challenges attempted that include `c`.
- `available(c)` = distinct curriculum challenges that include `c`.
- `coverage(c) = attempted / available` (0 when `available` is 0).
- `mastery(c) = round(bestScore * (0.5 + 0.5 * coverage))`, or 0 when there is no best score.
- `readiness = round(mean(mastery))` over all nine competencies.
- Bands: `< 40 Foundation`, `< 70 Practicing`, `< 85 Interview ready`, otherwise `Strong`.

## Presentation

The page shows readiness, one bar per competency with the number and band in text (never colour
alone), the three weakest competencies with a challenge that covers each, and the five most recent
scored attempts. With no scores, it shows a start state instead of an empty chart.

All numbers come from `src/domain/mastery/compute.ts`. The page makes one query for scored
attempts and one content load; it does not query per competency.
