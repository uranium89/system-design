import type { RubricCheck } from "@/domain/content/types";
import type { DesignGraph } from "@/domain/graph/types";

import type { RuleOutcome } from "../types";
import { forbidsNode } from "./forbids-node";
import { maxCount } from "./max-count";
import { requiresEdge } from "./requires-edge";
import { requiresLabel } from "./requires-label";
import { requiresNode } from "./requires-node";
import { requiresPath } from "./requires-path";

export const rules = {
  "requires-node": requiresNode,
  "forbids-node": forbidsNode,
  "requires-edge": requiresEdge,
  "requires-path": requiresPath,
  "max-count": maxCount,
  "requires-label": requiresLabel,
} satisfies Record<RubricCheck["kind"], unknown>;

export function runRule(graph: DesignGraph, check: RubricCheck): RuleOutcome {
  const rule = rules[check.kind] as (input: DesignGraph, rubricCheck: RubricCheck) => RuleOutcome;
  return rule(graph, check);
}
