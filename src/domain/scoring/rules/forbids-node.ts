import type { RubricCheck } from "@/domain/content/types";
import type { DesignGraph } from "@/domain/graph/types";

import type { RuleOutcome } from "../types";

export function forbidsNode(
  graph: DesignGraph,
  check: Extract<RubricCheck, { kind: "forbids-node" }>,
): RuleOutcome {
  const count = graph.nodes.filter((node) => node.kind === check.nodeKind).length;
  const passed = count === 0;

  return {
    passed,
    rationale: `Found ${count} ${check.nodeKind} node${count === 1 ? "" : "s"}; none allowed.`,
  };
}
