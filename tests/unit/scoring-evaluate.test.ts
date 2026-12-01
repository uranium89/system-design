import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import { loadCurriculum } from "@/domain/content/load";
import type { RubricCheck } from "@/domain/content/types";
import { evaluateDesign } from "@/domain/scoring/evaluate";
import { RubricError } from "@/domain/scoring/types";
import type { DesignGraph, GraphEdge, GraphNode } from "@/domain/graph/types";

function node(kind: GraphNode["kind"], label = kind): GraphNode {
  return { id: randomUUID(), kind, label, position: { x: 0, y: 0 } };
}

function edge(source: GraphNode, target: GraphNode): GraphEdge {
  return { id: randomUUID(), source: source.id, target: target.id };
}

function graph(nodes: GraphNode[], edges: GraphEdge[] = []): DesignGraph {
  return { version: 1, nodes, edges };
}

async function rubric() {
  const curriculum = await loadCurriculum();
  const challenge = curriculum.challengeById.get("url-shortener");
  if (!challenge) throw new Error("missing sample challenge");
  return challenge.rubric;
}

function check(overrides: Partial<RubricCheck> & { id: string; points: number }): RubricCheck {
  return {
    kind: "requires-node",
    description: "A check",
    nodeKind: "cache",
    minCount: 1,
    ...overrides,
  } as RubricCheck;
}

describe("evaluateDesign", () => {
  it("throws RubricError naming a 99-point total", async () => {
    const base = await rubric();
    const broken = {
      ...base,
      checks: base.checks.map((item, index) =>
        index === 0 ? { ...item, points: item.points - 1 } : item,
      ),
    };
    expect(() => evaluateDesign(graph([]), broken)).toThrow(RubricError);
    expect(() => evaluateDesign(graph([]), broken)).toThrow(/99/);
  });

  it("throws RubricError for a duplicate check id", () => {
    const checks = [
      check({ id: "same", points: 50 }),
      check({ id: "same", points: 50, kind: "forbids-node", nodeKind: "external" }),
    ];
    expect(() => evaluateDesign(graph([]), { version: "1", checks })).toThrow(/Duplicate rubric check id "same"/);
  });

  it("scores an empty graph at the sum of forbids-node checks", async () => {
    const result = evaluateDesign(graph([]), await rubric());
    const forbids = (await rubric()).checks.filter((item) => item.kind === "forbids-node");
    const expected = forbids.reduce((sum, item) => sum + item.points, 0);

    expect(result.total).toBe(expected);
    expect(result.total).toBe(10);
    expect(result.checks.filter((item) => !item.passed).every((item) => item.rationale.includes("Found 0"))).toBe(true);
  });

  it("scores a well-formed reference design at 100", async () => {
    const gateway = node("gateway");
    const service = node("service");
    const cache = node("cache");
    const database = node("database");
    const design = graph([gateway, service, cache, database], [edge(service, cache)]);

    const result = evaluateDesign(design, await rubric());
    expect(result.total).toBe(100);
    expect(result.checks.every((item) => item.passed)).toBe(true);
  });

  it("is deterministic and independent of node and edge order", async () => {
    const gateway = node("gateway");
    const service = node("service");
    const cache = node("cache");
    const database = node("database");
    const edges = [edge(service, cache), edge(gateway, service)];
    const base = await rubric();

    const first = evaluateDesign(graph([gateway, service, cache, database], edges), base);
    const second = evaluateDesign(graph([gateway, service, cache, database], edges), base);
    expect(second).toEqual(first);

    const shuffled = evaluateDesign(
      graph([database, cache, service, gateway], [...edges].reverse()),
      base,
    );
    expect(shuffled.total).toBe(first.total);
    expect(shuffled.checks.map((item) => item.passed)).toEqual(first.checks.map((item) => item.passed));
  });

  it("scores 100 evaluations of a 60-node, 120-edge graph under 1000 ms", async () => {
    const nodes = Array.from({ length: 60 }, (_, index) =>
      node(index % 3 === 0 ? "service" : index % 3 === 1 ? "cache" : "database"),
    );
    const edges: GraphEdge[] = [];
    for (let index = 0; index < 60; index += 1) {
      edges.push(edge(nodes[index]!, nodes[(index + 1) % 60]!));
      edges.push(edge(nodes[index]!, nodes[(index + 2) % 60]!));
    }
    const design = graph(nodes, edges);
    const base = await rubric();

    const started = performance.now();
    for (let index = 0; index < 100; index += 1) evaluateDesign(design, base);
    const elapsed = performance.now() - started;

    expect(elapsed).toBeLessThan(1000);
  });
});
