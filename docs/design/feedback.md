# Feedback

## Submission

The canvas asks for confirmation, then calls one server action. The action checks ownership, draft
status and the stored rubric version, parses the graph, rejects an empty design, scores it, and
writes the score and the `scored` status in one transaction. The update only applies while the
attempt is still a draft, so two concurrent submissions produce one score row and one status
change.

## Report

The report reads the stored `checks` JSON, never the current rubric, so a later content edit cannot
change a historical score. It shows the total, the band (Foundation / Practicing / Interview
ready / Strong), and every check with pass/fail, points, description and rationale.

## Retry

"Try again" creates a new empty draft for the same challenge and leaves the scored attempt
untouched. The old attempt stays read-only; opening the design route without a draft shows a
banner and a link to its report instead of an editor.
