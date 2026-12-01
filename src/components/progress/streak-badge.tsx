export function StreakBadge({ current }: { current: number }) {
  if (current < 1) return null;

  return (
    <span
      className="rounded-small border border-border px-2 py-0.5 text-caption"
      aria-label={`${current} day streak`}
    >
      {`${current} day streak`}
    </span>
  );
}
