import { GraphValidationError } from "./schema";
import { GRAPH_LIMITS, type DesignGraph, type GraphEdge, type GraphNode } from "./types";

function fail(path: string, message: string): never {
  throw new GraphValidationError([{ path, message }]);
}

export function addNode(graph: DesignGraph, node: GraphNode): DesignGraph {
  if (graph.nodes.length >= GRAPH_LIMITS.maxNodes) {
    fail("nodes", `A design can contain at most ${GRAPH_LIMITS.maxNodes} nodes.`);
  }
  if (graph.nodes.some((existing) => existing.id === node.id)) {
    fail("nodes", `Duplicate node id "${node.id}".`);
  }
  return { ...graph, nodes: [...graph.nodes, node] };
}

export function removeNode(graph: DesignGraph, nodeId: string): DesignGraph {
  return {
    ...graph,
    nodes: graph.nodes.filter((node) => node.id !== nodeId),
    edges: graph.edges.filter((edge) => edge.source !== nodeId && edge.target !== nodeId),
  };
}

export function connect(graph: DesignGraph, edge: GraphEdge): DesignGraph {
  if (edge.source === edge.target) {
    fail("edges", "Self-loops are not allowed.");
  }
  if (!graph.nodes.some((node) => node.id === edge.source)) {
    fail("edges", "Edge source does not exist.");
  }
  if (!graph.nodes.some((node) => node.id === edge.target)) {
    fail("edges", "Edge target does not exist.");
  }
  if (graph.edges.some((existing) => existing.source === edge.source && existing.target === edge.target)) {
    fail("edges", "That connection already exists.");
  }
  if (graph.edges.length >= GRAPH_LIMITS.maxEdges) {
    fail("edges", `A design can contain at most ${GRAPH_LIMITS.maxEdges} edges.`);
  }
  return { ...graph, edges: [...graph.edges, edge] };
}

export function moveNode(
  graph: DesignGraph,
  nodeId: string,
  position: { x: number; y: number },
): DesignGraph {
  return {
    ...graph,
    nodes: graph.nodes.map((node) => (node.id === nodeId ? { ...node, position } : node)),
  };
}
