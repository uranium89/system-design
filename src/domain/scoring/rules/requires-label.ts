import type { RubricCheck } from "@/domain/content/types";
import type { DesignGraph } from "@/domain/graph/types";

import type { RuleOutcome } from "../types";

export function requiresLabel(
  graph: DesignGraph,
  check: Extract<RubricCheck, { kind: "requires-label" }>,
): RuleOutcome {
  const terms = check.anyOf.map((term) => term.toLowerCase());
  const match = graph.nodes.find((node) => {
    if (node.kind !== check.nodeKind) return false;
    const haystack = `${node.label} ${node.notes ?? ""}`.toLowerCase();
    return terms.some((term) => haystack.includes(term));
  });

  return {
    passed: Boolean(match),
    rationale: match
      ? `A ${check.nodeKind} node mentions one of: ${check.anyOf.join(", ")}.`
      : `No ${check.nodeKind} node mentions any of: ${check.anyOf.join(", ")}.`,
  };
}
