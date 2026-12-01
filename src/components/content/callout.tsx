import type { ReactNode } from "react";

const labels = {
  note: "Note",
  warning: "Warning",
  tradeoff: "Trade-off",
} as const;

const icons = {
  note: "i",
  warning: "!",
  tradeoff: "⇄",
} as const;

export function Callout({
  variant = "note",
  children,
}: {
  variant?: keyof typeof labels;
  children?: ReactNode;
}) {
  return (
    <aside
      className="my-4 rounded-base border border-border bg-surface p-4"
      aria-label={labels[variant]}
    >
      <p className="mb-1 flex items-center gap-2 text-caption font-semibold uppercase tracking-wide text-muted-foreground">
        <span aria-hidden="true" className="font-mono">
          {icons[variant]}
        </span>
        {labels[variant]}
      </p>
      <div className="text-body">{children}</div>
    </aside>
  );
}
