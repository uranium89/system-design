import type { RubricCheck } from "@/domain/content/types";
import type { DesignGraph } from "@/domain/graph/types";

import type { RuleOutcome } from "../types";

export function requiresPath(
  graph: DesignGraph,
  check: Extract<RubricCheck, { kind: "requires-path" }>,
): RuleOutcome {
  const kindById = new Map(graph.nodes.map((node) => [node.id, node.kind]));
  const adjacency = new Map<string, string[]>();
  for (const edge of graph.edges) {
    const bucket = adjacency.get(edge.source);
    if (bucket) bucket.push(edge.target);
    else adjacency.set(edge.source, [edge.target]);
  }

  const visited = new Set<string>();
  const queue: string[] = [];

  for (const node of graph.nodes) {
    if (node.kind !== check.fromKind) continue;
    for (const neighbour of adjacency.get(node.id) ?? []) {
      if (!visited.has(neighbour)) {
        visited.add(neighbour);
        queue.push(neighbour);
      }
    }
  }

  let passed = false;
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) break;
    if (kindById.get(current) === check.toKind) {
      passed = true;
      break;
    }
    for (const neighbour of adjacency.get(current) ?? []) {
      if (!visited.has(neighbour)) {
        visited.add(neighbour);
        queue.push(neighbour);
      }
    }
  }

  const fromCount = graph.nodes.filter((node) => node.kind === check.fromKind).length;
  const toCount = graph.nodes.filter((node) => node.kind === check.toKind).length;

  return {
    passed,
    rationale: passed
      ? `Found ${fromCount} ${check.fromKind} nodes and ${toCount} ${check.toKind} nodes; a directed path exists.`
      : `Found ${fromCount} ${check.fromKind} nodes and ${toCount} ${check.toKind} nodes; no directed path exists.`,
  };
}
