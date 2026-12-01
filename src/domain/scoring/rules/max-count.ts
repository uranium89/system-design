import type { RubricCheck } from "@/domain/content/types";
import type { DesignGraph } from "@/domain/graph/types";

import type { RuleOutcome } from "../types";

export function maxCount(
  graph: DesignGraph,
  check: Extract<RubricCheck, { kind: "max-count" }>,
): RuleOutcome {
  const count = graph.nodes.filter((node) => node.kind === check.nodeKind).length;

  return {
    passed: count <= check.max,
    rationale: `Found ${count} ${check.nodeKind} node${count === 1 ? "" : "s"}; at most ${check.max} allowed.`,
  };
}
