# Rubric review checklist

Two reviewers read every rubric before it merges. A rubric that teaches the wrong design is worse
than no rubric.

## Every check

- [ ] Maps to a design decision the learner can make on the canvas.
- [ ] Cannot be satisfied by accident (for example, a `requires-node` check that passes because
      the starter template already contains the node).
- [ ] Has a description that names the decision, not the implementation detail.
- [ ] Is worth points proportional to how much it matters.

## The rubric as a whole

- [ ] Points total exactly 100.
- [ ] At least 3 checks.
- [ ] The core competency of the challenge is worth at least 40 points.
- [ ] At least one `forbids-node` check, unless there is a written reason not to have one.
- [ ] No two checks test the same `(kind, nodeKind)` pair without a reason.
- [ ] An empty design scores only the `forbids-node` checks, never a passing structural check.

## Before merging

- [ ] `pnpm content:validate` output is pasted into the PR.
- [ ] A reference design scoring 100 is described in the PR (or added to tests).
- [ ] A plausible wrong design and its score are described in the PR.
