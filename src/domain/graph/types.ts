import type { NodeKind } from "@/domain/content/types";

export interface GraphNode {
  id: string;
  kind: NodeKind;
  label: string;
  position: { x: number; y: number };
  notes?: string;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface DesignGraph {
  version: 1;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export const GRAPH_LIMITS = {
  maxNodes: 60,
  maxEdges: 120,
  maxLabel: 60,
  maxNotes: 500,
} as const;

export const EMPTY_GRAPH: DesignGraph = { version: 1, nodes: [], edges: [] };
