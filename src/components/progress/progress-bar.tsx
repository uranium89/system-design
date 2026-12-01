export function ProgressBar({
  completed,
  total,
  percent,
}: {
  completed: number;
  total: number;
  percent: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <div
        role="progressbar"
        aria-label={`${completed} of ${total} lessons complete`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 w-full max-w-48 overflow-hidden rounded-small bg-muted"
      >
        <div className="h-full rounded-small bg-primary" style={{ width: `${percent}%` }} />
      </div>
      <span className="shrink-0 text-caption text-muted-foreground">
        {`${completed} / ${total} · ${percent}%`}
      </span>
    </div>
  );
}
