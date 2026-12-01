import type { RubricCheck } from "@/domain/content/types";
import type { DesignGraph } from "@/domain/graph/types";

import type { RuleOutcome } from "../types";

export function requiresEdge(
  graph: DesignGraph,
  check: Extract<RubricCheck, { kind: "requires-edge" }>,
): RuleOutcome {
  const kindById = new Map(graph.nodes.map((node) => [node.id, node.kind]));
  const passed = graph.edges.some(
    (edge) =>
      kindById.get(edge.source) === check.fromKind && kindById.get(edge.target) === check.toKind,
  );

  const fromCount = graph.nodes.filter((node) => node.kind === check.fromKind).length;
  const toCount = graph.nodes.filter((node) => node.kind === check.toKind).length;

  return {
    passed,
    rationale: passed
      ? `Found ${fromCount} ${check.fromKind} nodes and ${toCount} ${check.toKind} nodes; direct ${check.fromKind} -> ${check.toKind} edge present.`
      : `Found ${fromCount} ${check.fromKind} nodes and ${toCount} ${check.toKind} nodes; no direct ${check.fromKind} -> ${check.toKind} edge.`,
  };
}
