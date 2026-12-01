import type { RubricCheck } from "@/domain/content/types";
import type { DesignGraph } from "@/domain/graph/types";

import type { RuleOutcome } from "../types";

export function requiresNode(
  graph: DesignGraph,
  check: Extract<RubricCheck, { kind: "requires-node" }>,
): RuleOutcome {
  const count = graph.nodes.filter((node) => node.kind === check.nodeKind).length;
  const passed = count >= check.minCount;

  return {
    passed,
    rationale: `Found ${count} ${check.nodeKind} node${count === 1 ? "" : "s"}; at least ${check.minCount} required.`,
  };
}
