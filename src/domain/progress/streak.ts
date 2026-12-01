export interface StreakResult {
  current: number;
  longest: number;
}

const DAY_MS = 86_400_000;

function dayNumber(isoDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const time = Date.parse(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(time)) return null;
  return Math.floor(time / DAY_MS);
}

/**
 * Counts consecutive UTC days. A streak ending today or yesterday is still
 * current: it only breaks after a full day is missed. Duplicates are ignored.
 */
export function computeStreak(dates: readonly string[], today: string): StreakResult {
  const days = new Set<number>();
  for (const date of dates) {
    const day = dayNumber(date);
    if (day !== null) days.add(day);
  }

  const todayNumber = dayNumber(today);
  if (todayNumber === null || days.size === 0) {
    return { current: 0, longest: 0 };
  }

  const sorted = [...days].sort((a, b) => a - b);
  let longest = 1;
  let run = 1;
  for (let index = 1; index < sorted.length; index += 1) {
    if (sorted[index] === sorted[index - 1]! + 1) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 1;
    }
  }

  let cursor: number | null = null;
  if (days.has(todayNumber)) cursor = todayNumber;
  else if (days.has(todayNumber - 1)) cursor = todayNumber - 1;

  let current = 0;
  while (cursor !== null && days.has(cursor)) {
    current += 1;
    cursor -= 1;
  }

  return { current, longest };
}
