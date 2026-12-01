# Design canvas

## Graph contract

`DesignGraph` is versioned (`version: 1`) and frozen for the scorer. Nodes carry a kind, a label,
a position and optional notes; edges are directed and may carry a label. Limits: 60 nodes, 120
edges, 60-character labels, 500-character notes. `parseDesignGraph` is the only entry for
untrusted input and reports a field path for every issue.

## Interaction

- The palette lists all nine node kinds. Clicking or pressing Enter adds a node at the viewport
  centre. A keyboard-only path exists for every action: palette → node → inspector → Connect to.
- Nodes are draggable; positions survive reload. Selection opens the inspector for label, notes
  and connections. An empty label blocks saving and shows a field error.
- `Delete`/`Backspace` removes the selected node and its edges. `Cmd/Ctrl+Z` and
  `Cmd/Ctrl+Shift+Z` undo and redo the last 20 mutations.
- Below 1024 px the palette collapses into a `details` drawer and the canvas stays full width.

## Saving

Autosave fires 1500 ms after the last change. The toolbar shows `Saving…`, `Saved HH:MM` or
`Not saved — retry`. A failed save keeps the graph in memory and retries on the next change or on
Retry. Leaving with unsaved changes triggers the browser confirmation. Every read and write
checks ownership server-side; another user's attempt is reported as 404, not 403.
