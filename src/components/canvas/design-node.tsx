"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";

import type { NodeKind } from "@/domain/content/types";

export interface DesignNodeData {
  kind: NodeKind;
  label: string;
  notes?: string;
  [key: string]: unknown;
}

export type DesignNodeType = Node<DesignNodeData, "design">;

const styles: Record<NodeKind, { icon: string; accent: string }> = {
  client: { icon: "◻", accent: "text-foreground" },
  gateway: { icon: "⇥", accent: "text-primary" },
  service: { icon: "⚙", accent: "text-primary" },
  cache: { icon: "⚡", accent: "text-warning" },
  database: { icon: "▤", accent: "text-foreground" },
  queue: { icon: "≡", accent: "text-muted-foreground" },
  storage: { icon: "▣", accent: "text-muted-foreground" },
  worker: { icon: "◷", accent: "text-muted-foreground" },
  external: { icon: "↗", accent: "text-destructive" },
};

export function DesignNodeView({ data, selected }: NodeProps<DesignNodeType>) {
  const style = styles[data.kind];

  return (
    <div
      className={`min-w-36 rounded-base border-2 bg-surface px-3 py-2 text-caption shadow-sm ${
        selected ? "border-primary" : "border-border"
      }`}
    >
      <Handle type="target" position={Position.Left} />
      <p className={`text-caption font-semibold uppercase tracking-wide ${style.accent}`}>
        <span aria-hidden="true" className="mr-1 font-mono">
          {style.icon}
        </span>
        {data.kind}
      </p>
      <p className="mt-0.5 font-medium">{data.label || "(no label)"}</p>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
