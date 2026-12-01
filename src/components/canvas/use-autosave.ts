"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { saveGraph } from "@/app/challenges/actions";
import type { DesignGraph } from "@/domain/graph/types";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export function useAutosave({
  attemptId,
  graph,
  enabled,
}: {
  attemptId: string;
  graph: DesignGraph;
  enabled: boolean;
}) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const lastSaved = useRef(JSON.stringify(graph));
  const latest = useRef(graph);
  latest.current = graph;

  const save = useCallback(async () => {
    setStatus("saving");

    let result: Awaited<ReturnType<typeof saveGraph>>;
    try {
      result = await saveGraph({ attemptId, graph: latest.current });
    } catch {
      setStatus("error");
      return false;
    }

    if (result.ok) {
      lastSaved.current = JSON.stringify(latest.current);
      setSavedAt(
        new Date(result.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      );
      setStatus("saved");
      setDirty(false);
      return true;
    }

    setStatus("error");
    return false;
  }, [attemptId]);

  useEffect(() => {
    if (!enabled) return;

    if (JSON.stringify(graph) === lastSaved.current) {
      setDirty(false);
      return;
    }

    setDirty(true);
    const timer = window.setTimeout(() => {
      void save();
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [graph, enabled, save]);

  return { status, savedAt, dirty, save };
}
