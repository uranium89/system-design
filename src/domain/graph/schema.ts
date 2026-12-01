import { z } from "zod";

import { NODE_KINDS } from "@/domain/content/types";

import { GRAPH_LIMITS, type DesignGraph } from "./types";

export interface GraphIssue {
  path: string;
  message: string;
}

export class GraphValidationError extends Error {
  readonly issues: GraphIssue[];

  constructor(issues: GraphIssue[]) {
    super(`Invalid design graph: ${issues[0]?.message ?? "unknown error"}`);
    this.name = "GraphValidationError";
    this.issues = issues;
  }
}

const positionSchema = z
  .object({
    x: z.number().min(-100_000).max(100_000),
    y: z.number().min(-100_000).max(100_000),
  })
  .strict();

const nodeSchema = z
  .object({
    id: z.string().uuid(),
    kind: z.enum(NODE_KINDS),
    label: z.string().min(1).max(GRAPH_LIMITS.maxLabel),
    position: positionSchema,
    notes: z.string().max(GRAPH_LIMITS.maxNotes).optional(),
  })
  .strict();

const edgeSchema = z
  .object({
    id: z.string().uuid(),
    source: z.string().uuid(),
    target: z.string().uuid(),
    label: z.string().max(GRAPH_LIMITS.maxLabel).optional(),
  })
  .strict();

const graphSchema = z
  .object({
    version: z.literal(1),
    nodes: z.array(nodeSchema).max(GRAPH_LIMITS.maxNodes),
    edges: z.array(edgeSchema).max(GRAPH_LIMITS.maxEdges),
  })
  .strict();

export function parseDesignGraph(input: unknown): DesignGraph {
  const issues: GraphIssue[] = [];
  const parsed = graphSchema.safeParse(input);

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      issues.push({
        path: issue.path.length > 0 ? issue.path.join(".") : "$",
        message: issue.message,
      });
    }
    throw new GraphValidationError(issues);
  }

  const nodeIds = new Set<string>();
  parsed.data.nodes.forEach((node, index) => {
    if (nodeIds.has(node.id)) {
      issues.push({ path: `nodes.${index}.id`, message: `Duplicate node id "${node.id}".` });
    }
    nodeIds.add(node.id);
  });

  const pairs = new Set<string>();
  parsed.data.edges.forEach((edge, index) => {
    if (!nodeIds.has(edge.source)) {
      issues.push({
        path: `edges.${index}.source`,
        message: `Edge references a missing source node "${edge.source}".`,
      });
    }
    if (!nodeIds.has(edge.target)) {
      issues.push({
        path: `edges.${index}.target`,
        message: `Edge references a missing target node "${edge.target}".`,
      });
    }
    if (edge.source === edge.target) {
      issues.push({ path: `edges.${index}.target`, message: "Self-loops are not allowed." });
    }
    const pair = `${edge.source}->${edge.target}`;
    if (pairs.has(pair)) {
      issues.push({
        path: `edges.${index}`,
        message: `Duplicate connection from "${edge.source}" to "${edge.target}".`,
      });
    }
    pairs.add(pair);
  });

  if (issues.length > 0) throw new GraphValidationError(issues);
  return parsed.data;
}
