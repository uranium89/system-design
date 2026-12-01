import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import { GraphValidationError, parseDesignGraph } from "@/domain/graph/schema";
import type { DesignGraph, GraphEdge, GraphNode } from "@/domain/graph/types";

function node(overrides: Partial<GraphNode> = {}): GraphNode {
  return {
    id: randomUUID(),
    kind: "service",
    label: "Service",
    position: { x: 0, y: 0 },
    ...overrides,
  };
}

function edge(source: string, target: string): GraphEdge {
  return { id: randomUUID(), source, target };
}

function graph(nodes: GraphNode[], edges: GraphEdge[] = []): DesignGraph {
  return { version: 1, nodes, edges };
}

function issuesOf(input: unknown): { path: string; message: string }[] {
  try {
    parseDesignGraph(input);
  } catch (error) {
    if (error instanceof GraphValidationError) return error.issues;
    throw error;
  }
  throw new Error("expected GraphValidationError");
}

describe("parseDesignGraph", () => {
  it("accepts a valid graph", () => {
    const a = node();
    const b = node({ kind: "cache" });
    const parsed = parseDesignGraph(graph([a, b], [edge(a.id, b.id)]));
    expect(parsed.nodes).toHaveLength(2);
    expect(parsed.edges).toHaveLength(1);
  });

  it("rejects 61 nodes", () => {
    const nodes = Array.from({ length: 61 }, () => node());
    expect(issuesOf(graph(nodes)).some((issue) => issue.path === "nodes")).toBe(true);
  });

  it("rejects an unknown node kind", () => {
    const bad = { ...node(), kind: "satellite" };
    expect(issuesOf(graph([bad as unknown as GraphNode])).some((issue) => issue.path === "nodes.0.kind")).toBe(true);
  });

  it("rejects a 61-character label", () => {
    const bad = node({ label: "x".repeat(61) });
    expect(issuesOf(graph([bad])).some((issue) => issue.path === "nodes.0.label")).toBe(true);
  });

  it("rejects a dangling edge", () => {
    const a = node();
    const issues = issuesOf(graph([a], [edge(a.id, randomUUID())]));
    expect(issues.some((issue) => issue.path === "edges.0.target")).toBe(true);
  });

  it("rejects a duplicate node id", () => {
    const a = node();
    const issues = issuesOf(graph([a, { ...a }]));
    expect(issues.some((issue) => issue.path === "nodes.1.id")).toBe(true);
  });

  it("rejects a self-loop", () => {
    const a = node();
    expect(issuesOf(graph([a], [edge(a.id, a.id)])).some((issue) => issue.path === "edges.0.target")).toBe(true);
  });

  it("rejects a duplicate connection pair", () => {
    const a = node();
    const b = node();
    const issues = issuesOf(graph([a, b], [edge(a.id, b.id), edge(a.id, b.id)]));
    expect(issues.some((issue) => issue.path === "edges.1")).toBe(true);
  });
});
