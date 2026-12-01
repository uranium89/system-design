"use client";

import { Button } from "@/components/ui/button";

import type { SaveStatus } from "./use-autosave";

export function CanvasToolbar({
  status,
  savedAt,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onZoomIn,
  onZoomOut,
  onFit,
  onSaveNow,
}: {
  status: SaveStatus;
  savedAt: string | null;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onSaveNow: () => void;
}) {
  const label =
    status === "saving"
      ? "Saving…"
      : status === "saved" && savedAt
        ? `Saved ${savedAt}`
        : status === "error"
          ? "Not saved — retry"
          : "All changes saved";

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-base border border-border bg-surface p-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onZoomIn} aria-label="Zoom in">
          Zoom in
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onZoomOut} aria-label="Zoom out">
          Zoom out
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onFit}>
          Fit
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="Undo"
        >
          Undo
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRedo}
          disabled={!canRedo}
          aria-label="Redo"
        >
          Redo
        </Button>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <span
          role="status"
          className={status === "error" ? "text-caption text-destructive" : "text-caption text-muted-foreground"}
        >
          {label}
        </span>
        {status === "error" ? (
          <Button type="button" variant="secondary" size="sm" onClick={onSaveNow}>
            Retry
          </Button>
        ) : null}
      </div>
    </div>
  );
}
