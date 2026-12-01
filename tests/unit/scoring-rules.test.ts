import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import type { RubricCheck } from "@/domain/content/types";
import { evaluateDesign } from "@/domain/scoring/evaluate";
import type { DesignGraph, GraphEdge, GraphNode } from "@/domain/graph/types";

function node(kind: GraphNode["kind"], overrides: Partial<GraphNode> = {}): GraphNode {
  return { id: randomUUID(), kind, label: kind, position: { x: 0, y: 0 }, ...overrides };
}

function edge(source: GraphNode, target: GraphNode): GraphEdge {
  return { id: randomUUID(), source: source.id, target: target.id };
}

function graph(nodes: GraphNode[], edges: GraphEdge[] = []): DesignGraph {
  return { version: 1, nodes, edges };
}

function scoreOne(input: DesignGraph, check: RubricCheck) {
  const result = evaluateDesign(input, { version: "test", checks: [{ ...check, points: 100 }] });
  return result.checks[0]!;
}

describe("requires-node", () => {
  it("fails with the observed count and passes at the minimum", () => {
    const cache = node("cache");
    const failing = scoreOne(graph([cache]), {
      id: "c",
      kind: "requires-node",
      points: 100,
      description: "Two caches",
      nodeKind: "cache",
      minCount: 2,
    });
    expect(failing.passed).toBe(false);
    expect(failing.rationale).toContain("Found 1 cache node");
    expect(failing.rationale).toContain("at least 2");

    const passing = scoreOne(graph([cache, node("cache")]), {
      id: "c",
      kind: "requires-node",
      points: 100,
      description: "Two caches",
      nodeKind: "cache",
      minCount: 2,
    });
    expect(passing.passed).toBe(true);
    expect(passing.awarded).toBe(100);
  });
});

describe("forbids-node", () => {
  it("passes on an empty graph and fails when the node exists", () => {
    const check: RubricCheck = {
      id: "f",
      kind: "forbids-node",
      points: 100,
      description: "No cache",
      nodeKind: "cache",
    };
    expect(scoreOne(graph([]), check).passed).toBe(true);
    expect(scoreOne(graph([node("cache")]), check).passed).toBe(false);
  });
});

describe("requires-edge and requires-path", () => {
  it("fails a direct edge but passes a path through an intermediate node", () => {
    const service = node("service");
    const queue = node("queue");
    const cache = node("cache");
    const input = graph([service, queue, cache], [edge(service, queue), edge(queue, cache)]);

    const direct = scoreOne(input, {
      id: "e",
      kind: "requires-edge",
      points: 100,
      description: "Direct service to cache",
      fromKind: "service",
      toKind: "cache",
    });
    expect(direct.passed).toBe(false);

    const path = scoreOne(input, {
      id: "p",
      kind: "requires-path",
      points: 100,
      description: "Path from service to cache",
      fromKind: "service",
      toKind: "cache",
    });
    expect(path.passed).toBe(true);
  });

  it("terminates on a cycle and respects unreachable targets", () => {
    const service = node("service");
    const queue = node("queue");
    const cache = node("cache");
    const isolated = node("cache");
    const input = graph(
      [service, queue, cache, isolated],
      [edge(service, queue), edge(queue, cache), edge(cache, queue)],
    );

    expect(
      scoreOne(input, {
        id: "p1",
        kind: "requires-path",
        points: 100,
        description: "Reachable",
        fromKind: "service",
        toKind: "cache",
      }).passed,
    ).toBe(true);

    const unreachable = node("cache");
    const input2 = graph([service, queue, unreachable], [edge(service, queue), edge(queue, service)]);
    expect(
      scoreOne(input2, {
        id: "p2",
        kind: "requires-path",
        points: 100,
        description: "Unreachable",
        fromKind: "service",
        toKind: "cache",
      }).passed,
    ).toBe(false);
  });
});

describe("max-count", () => {
  it("passes at exactly max and fails at max + 1", () => {
    const check: RubricCheck = {
      id: "m",
      kind: "max-count",
      points: 100,
      description: "At most two",
      nodeKind: "cache",
      max: 2,
    };
    expect(scoreOne(graph([node("cache"), node("cache")]), check).passed).toBe(true);
    expect(scoreOne(graph([node("cache"), node("cache"), node("cache")]), check).passed).toBe(false);
  });
});

describe("requires-label", () => {
  it("is case-insensitive and checks both label and notes", () => {
    const check: RubricCheck = {
      id: "l",
      kind: "requires-label",
      points: 100,
      description: "Name the cache",
      nodeKind: "cache",
      anyOf: ["redis", "memcached"],
    };

    expect(scoreOne(graph([node("cache", { label: "REDIS" })]), check).passed).toBe(true);
    expect(scoreOne(graph([node("cache", { label: "Cache", notes: "memcached layer" })]), check).passed).toBe(true);
    expect(scoreOne(graph([node("cache", { label: "Cache" })]), check).passed).toBe(false);
    expect(scoreOne(graph([node("service", { label: "Redis service" })]), check).passed).toBe(false);
  });
});
