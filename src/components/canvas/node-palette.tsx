"use client";

import { NODE_KINDS, type NodeKind } from "@/domain/content/types";

export function NodePalette({ onAdd }: { onAdd: (kind: NodeKind) => void }) {
  return (
    <ul className="flex flex-wrap gap-2 lg:flex-col">
      {NODE_KINDS.map((kind) => (
        <li key={kind}>
          <button
            type="button"
            onClick={() => onAdd(kind)}
            aria-label={`Add ${kind}`}
            className="w-full rounded-base border border-border bg-surface px-3 py-2 text-left text-caption hover:bg-muted"
          >
            {kind}
          </button>
        </li>
      ))}
    </ul>
  );
}
