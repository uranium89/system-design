"use client";

import { Background, Controls, ReactFlow, type Edge } from "@xyflow/react";

import type { DesignGraph } from "@/domain/graph/types";

import { DesignNodeView, type DesignNodeType } from "./design-node";

const nodeTypes = { design: DesignNodeView };

export function ReadOnlyCanvas({ graph }: { graph: DesignGraph }) {
  const nodes: DesignNodeType[] = graph.nodes.map((node) => ({
    id: node.id,
    type: "design",
    position: node.position,
    data: { kind: node.kind, label: node.label, notes: node.notes },
  }));
  const edges: Edge[] = graph.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label,
  }));

  return (
    <div className="h-[60vh] min-h-80 overflow-hidden rounded-base border border-border">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        fitView
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
