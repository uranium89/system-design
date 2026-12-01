"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
} from "@xyflow/react";

import { Button } from "@/components/ui/button";
import type { NodeKind } from "@/domain/content/types";
import { addNode, connect, moveNode, removeNode } from "@/domain/graph/mutate";
import type { DesignGraph, GraphNode } from "@/domain/graph/types";

import { CanvasToolbar } from "./canvas-toolbar";
import { SubmitButton } from "./submit-button";
import { DesignNodeView, type DesignNodeType } from "./design-node";
import { NodePalette } from "./node-palette";
import { useAutosave } from "./use-autosave";

const nodeTypes = { design: DesignNodeView };
const HISTORY_LIMIT = 21;

function toNodes(graph: DesignGraph): DesignNodeType[] {
  return graph.nodes.map((node) => ({
    id: node.id,
    type: "design",
    position: node.position,
    data: { kind: node.kind, label: node.label, notes: node.notes },
  }));
}

function toEdges(graph: DesignGraph): Edge[] {
  return graph.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label,
  }));
}

function graphFrom(nodes: DesignNodeType[], edges: Edge[]): DesignGraph {
  return {
    version: 1,
    nodes: nodes.map((node) => ({
      id: node.id,
      kind: node.data.kind,
      label: node.data.label,
      position: { x: node.position.x, y: node.position.y },
      ...(node.data.notes ? { notes: node.data.notes } : {}),
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      ...(typeof edge.label === "string" ? { label: edge.label } : {}),
    })),
  };
}

function defaultLabel(kind: NodeKind): string {
  return kind.charAt(0).toUpperCase() + kind.slice(1);
}

function CanvasInner({
  attemptId,
  challengeId,
  initialGraph,
  challengeTitle,
}: {
  attemptId: string;
  challengeId: string;
  initialGraph: DesignGraph;
  challengeTitle: string;
}) {
  const [nodes, setNodes, onNodesChange] = useNodesState<DesignNodeType>(toNodes(initialGraph));
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(toEdges(initialGraph));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [connectTarget, setConnectTarget] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const history = useRef<DesignGraph[]>([initialGraph]);
  const cursor = useRef(0);

  const graph = useMemo(() => graphFrom(nodes, edges), [nodes, edges]);
  const selected = nodes.find((node) => node.id === selectedId) ?? null;
  const labelInvalid = selected !== null && selected.data.label.trim().length === 0;

  const autosave = useAutosave({ attemptId, graph, enabled: !labelInvalid });

  const syncHistory = useCallback(() => {
    setCanUndo(cursor.current > 0);
    setCanRedo(cursor.current < history.current.length - 1);
  }, []);

  const record = useCallback(
    (next: DesignGraph) => {
      const entries = history.current.slice(0, cursor.current + 1);
      entries.push(next);
      while (entries.length > HISTORY_LIMIT) entries.shift();
      history.current = entries;
      cursor.current = entries.length - 1;
      syncHistory();
    },
    [syncHistory],
  );

  const applyGraph = useCallback(
    (next: DesignGraph) => {
      setNodes(toNodes(next));
      setEdges(toEdges(next));
      setSelectedId(null);
    },
    [setEdges, setNodes],
  );

  const undo = useCallback(() => {
    if (cursor.current <= 0) return;
    cursor.current -= 1;
    applyGraph(history.current[cursor.current] ?? initialGraph);
    syncHistory();
  }, [applyGraph, initialGraph, syncHistory]);

  const redo = useCallback(() => {
    if (cursor.current >= history.current.length - 1) return;
    cursor.current += 1;
    applyGraph(history.current[cursor.current] ?? initialGraph);
    syncHistory();
  }, [applyGraph, initialGraph, syncHistory]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key.toLowerCase() !== "z") return;
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [redo, undo]);

  useEffect(() => {
    if (!autosave.dirty) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [autosave.dirty]);

  const { screenToFlowPosition, zoomIn, zoomOut, fitView } = useReactFlow();

  const handleAdd = useCallback(
    (kind: NodeKind) => {
      const center = screenToFlowPosition({
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
      });
      const offset = (nodes.length % 6) * 28;
      const node: GraphNode = {
        id: crypto.randomUUID(),
        kind,
        label: defaultLabel(kind),
        position: { x: center.x + offset, y: center.y + offset },
      };
      try {
        const next = addNode(graph, node);
        applyGraph(next);
        record(next);
        setMessage(null);
      } catch {
        setMessage("Could not add a node.");
      }
    },
    [applyGraph, graph, nodes.length, record, screenToFlowPosition],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      try {
        const next = connect(graph, {
          id: crypto.randomUUID(),
          source: connection.source,
          target: connection.target,
        });
        applyGraph(next);
        record(next);
        setMessage(null);
      } catch {
        setMessage("Self-loops and duplicate connections are not allowed.");
      }
    },
    [applyGraph, graph, record],
  );

  const handleNodesDelete = useCallback(
    (deleted: Node[]) => {
      let next = graph;
      for (const node of deleted) next = removeNode(next, node.id);
      applyGraph(next);
      record(next);
    },
    [applyGraph, graph, record],
  );

  const handleDragStop = useCallback(
    (_event: MouseEvent | TouchEvent, node: Node) => {
      record(moveNode(graph, node.id, node.position));
    },
    [graph, record],
  );

  function updateSelected(patch: { label?: string; notes?: string }) {
    if (!selectedId) return;
    setNodes((current) =>
      current.map((node) =>
        node.id === selectedId ? { ...node, data: { ...node.data, ...patch } } : node,
      ),
    );
  }

  function connectFromInspector() {
    if (!selectedId || !connectTarget) return;
    try {
      const next = connect(graph, {
        id: crypto.randomUUID(),
        source: selectedId,
        target: connectTarget,
      });
      applyGraph(next);
      record(next);
      setConnectTarget("");
      setMessage(null);
    } catch {
      setMessage("That connection is not allowed.");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-heading font-semibold">{challengeTitle}</h1>
          <p className="text-caption text-muted-foreground">Design canvas</p>
        </div>
        <SubmitButton
          attemptId={attemptId}
          challengeId={challengeId}
          disabled={autosave.status === "saving"}
        />
      </div>

      <CanvasToolbar
        status={autosave.status}
        savedAt={autosave.savedAt}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        onZoomIn={() => void zoomIn()}
        onZoomOut={() => void zoomOut()}
        onFit={() => void fitView()}
        onSaveNow={() => void autosave.save()}
      />

      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="lg:w-44">
          <details className="rounded-base border border-border bg-surface p-3 lg:hidden">
            <summary className="cursor-pointer text-caption font-semibold">Components</summary>
            <div className="mt-3">
              <NodePalette onAdd={handleAdd} />
            </div>
          </details>
          <aside className="hidden lg:block" aria-label="Component palette">
            <p className="mb-2 text-caption font-semibold uppercase tracking-wide text-muted-foreground">
              Components
            </p>
            <NodePalette onAdd={handleAdd} />
          </aside>
        </div>

        <div className="h-[60vh] min-h-80 flex-1 overflow-hidden rounded-base border border-border">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={handleConnect}
            onNodesDelete={handleNodesDelete}
            onNodeDragStop={handleDragStop}
            onSelectionChange={({ nodes: selectedNodes }) =>
              setSelectedId(selectedNodes[0]?.id ?? null)
            }
            onNodeClick={(_event, node) => setSelectedId(node.id)}
            onPaneClick={() => setSelectedId(null)}
            deleteKeyCode={["Backspace", "Delete"]}
            fitView
          >
            <Background />
            <Controls />
          </ReactFlow>
        </div>

        <aside className="flex flex-col gap-3 lg:w-64" aria-label="Node inspector">
          <p className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">
            Inspector
          </p>
          {selected ? (
            <div className="flex flex-col gap-3 rounded-base border border-border bg-surface p-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="node-label" className="text-caption font-medium">
                  Label
                </label>
                <input
                  id="node-label"
                  value={selected.data.label}
                  maxLength={80}
                  onChange={(event) => updateSelected({ label: event.target.value })}
                  onBlur={() => record(graph)}
                  aria-invalid={labelInvalid || undefined}
                  className="h-9 rounded-base border border-border bg-surface px-2"
                />
                {labelInvalid ? (
                  <p role="alert" className="text-caption text-destructive">
                    Label is required.
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="node-notes" className="text-caption font-medium">
                  Notes
                </label>
                <textarea
                  id="node-notes"
                  value={selected.data.notes ?? ""}
                  maxLength={500}
                  rows={3}
                  onChange={(event) => updateSelected({ notes: event.target.value })}
                  onBlur={() => record(graph)}
                  className="rounded-base border border-border bg-surface px-2 py-1"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="connect-target" className="text-caption font-medium">
                  Connect to
                </label>
                <select
                  id="connect-target"
                  value={connectTarget}
                  onChange={(event) => setConnectTarget(event.target.value)}
                  className="h-9 rounded-base border border-border bg-surface px-2"
                >
                  <option value="">Choose a node</option>
                  {nodes
                    .filter((node) => node.id !== selected.id)
                    .map((node) => (
                      <option key={node.id} value={node.id}>
                        {node.data.label}
                      </option>
                    ))}
                </select>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={connectFromInspector}
                  disabled={!connectTarget}
                >
                  Connect
                </Button>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleNodesDelete([selected])}
              >
                Delete node
              </Button>
            </div>
          ) : (
            <p className="text-caption text-muted-foreground">
              Select a node to edit its label, notes and connections.
            </p>
          )}
        </aside>
      </div>

      {message ? (
        <p role="alert" className="text-caption text-destructive">
          {message}
        </p>
      ) : null}
    </div>
  );
}

export function CanvasShell(props: {
  attemptId: string;
  challengeId: string;
  initialGraph: DesignGraph;
  challengeTitle: string;
}) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}
