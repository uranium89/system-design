# How to write a challenge

A challenge is one directory under `content/challenges/<slug>/` with `challenge.json` and
`brief.mdx`. Run `pnpm content:new challenge <slug>` to get a valid skeleton, then replace the
content. `pnpm content:validate` must pass before you open a PR.

## The six check kinds

Every check is worth points and is awarded in full or not at all. The score is the sum of the
checks that pass.

### requires-node

The graph must contain at least `minCount` nodes of `nodeKind`.

```json
{ "id": "hot-cache", "kind": "requires-node", "points": 20,
  "description": "Cache the hot redirect path.",
  "nodeKind": "cache", "minCount": 1 }
```

### forbids-node

The graph must contain no node of `nodeKind`. Use it to name a design that looks plausible but
fails the constraints.

```json
{ "id": "no-third-party", "kind": "forbids-node", "points": 10,
  "description": "Do not put a third-party redirector on the hot path.",
  "nodeKind": "external" }
```

### requires-edge

A direct edge must exist from any node of `fromKind` to any node of `toKind`, in that direction.

```json
{ "id": "service-to-cache", "kind": "requires-edge", "points": 15,
  "description": "Connect the shortening service directly to the cache.",
  "fromKind": "service", "toKind": "cache" }
```

### requires-path

A directed path of length at least one must exist between the kinds. Use it when an intermediate
hop is legitimate; the learner does not have to draw the direct edge.

```json
{ "id": "service-reaches-db", "kind": "requires-path", "points": 10,
  "description": "Requests can reach the database from the service.",
  "fromKind": "service", "toKind": "database" }
```

### max-count

At most `max` nodes of `nodeKind` are allowed. Use it to punish duplication that the targets do
not justify.

```json
{ "id": "one-database", "kind": "max-count", "points": 10,
  "description": "One database is enough at this scale.",
  "nodeKind": "database", "max": 1 }
```

### requires-label

At least one node of `nodeKind` must mention one of the terms in its label or notes, case
insensitive. Use it when the decision is which technology, not which box.

```json
{ "id": "named-cache", "kind": "requires-label", "points": 10,
  "description": "Name the cache technology you would operate.",
  "nodeKind": "cache", "anyOf": ["redis", "memcached"] }
```

## Picking numeric targets

Targets are the numbers the design must survive: peak throughput, p99 latency, retention, budget.
Pick numbers that change the design. "10,000 redirects per second" forces a cache; "10 per second"
does not. Put the target in `targets` and, when a check depends on it, say so in the description.

## Writing a rationale-friendly description

The description is the sentence the learner reads after submitting. It must name the decision,
not the mechanism:

- Good: "Cache hot redirects so most reads never reach the database."
- Bad: "Has a cache node."

The engine writes the rationale from the observed graph, so the description only has to explain
why the decision matters.

## Worked example: url-shortener

`content/challenges/url-shortener/` uses 6 checks totalling 100: gateway (10), service (20),
cache (20), database (25), service-to-cache edge (15), and no third-party redirector (10). An
empty design scores 10, the single forbids-node check, which teaches that a rejection is still a
decision. A reference design with a gateway, service, cache, database and the direct service to
cache edge scores 100.

## Checklist before you open the PR

1. `pnpm content:new challenge <slug>` created the skeleton.
2. `pnpm content:validate` prints no errors.
3. Every check maps to a decision the brief asks for.
4. The points total exactly 100 and the core competency is worth at least 40.
5. `docs/authoring/rubric-checklist.md` has been read by two reviewers.
