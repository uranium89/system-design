import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import { addNode, connect, moveNode, removeNode } from "@/domain/graph/mutate";
import { GraphValidationError } from "@/domain/graph/schema";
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

const empty: DesignGraph = { version: 1, nodes: [], edges: [] };

describe("graph mutations", () => {
  it("adds a node without mutating the input", () => {
    const next = addNode(empty, node());
    expect(empty.nodes).toHaveLength(0);
    expect(next.nodes).toHaveLength(1);
  });

  it("removes a node and every edge touching it", () => {
    const a = node();
    const b = node();
    const c = node();
    const start = { version: 1 as const, nodes: [a, b, c], edges: [edge(a.id, b.id), edge(b.id, c.id)] };

    const next = removeNode(start, b.id);

    expect(next.nodes.map((item) => item.id)).toEqual([a.id, c.id]);
    expect(next.edges).toHaveLength(0);
  });

  it("rejects a self-loop", () => {
    const a = node();
    const start = { version: 1 as const, nodes: [a], edges: [] };
    expect(() => connect(start, edge(a.id, a.id))).toThrow(GraphValidationError);
  });

  it("rejects a duplicate pair", () => {
    const a = node();
    const b = node();
    const start = { version: 1 as const, nodes: [a, b], edges: [edge(a.id, b.id)] };
    expect(() => connect(start, edge(a.id, b.id))).toThrow(GraphValidationError);
  });

  it("rejects an edge to a missing node", () => {
    const a = node();
    const start = { version: 1 as const, nodes: [a], edges: [] };
    expect(() => connect(start, edge(a.id, randomUUID()))).toThrow(GraphValidationError);
  });

  it("moves a node and keeps the input intact", () => {
    const a = node();
    const start = { version: 1 as const, nodes: [a], edges: [] };
    const next = moveNode(start, a.id, { x: 12, y: 34 });
    expect(start.nodes[0]?.position).toEqual({ x: 0, y: 0 });
    expect(next.nodes[0]?.position).toEqual({ x: 12, y: 34 });
  });
});
