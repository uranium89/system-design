# Curriculum Map

The curriculum is the content backbone. Twelve modules, ordered from "one box" to "many boxes
that must agree". Each module ships lessons (concepts) and at least one challenge (practice).

A **competency** is the unit of mastery. Nine competencies, each mapped to modules and
challenges. Mastery is computed per competency from scored attempts (see SDL-005).

## Competencies

| ID | Competency | What mastery means |
|---|---|---|
| `scalability` | Scalability & load | Can size a system and add horizontal capacity without breaking state |
| `storage` | Data storage & modeling | Picks the right store, schema, and access pattern for the workload |
| `caching` | Caching | Knows what to cache, where, invalidation, and the failure mode |
| `consistency` | Consistency & transactions | Chooses a consistency model deliberately; knows the trade-off cost |
| `messaging` | Async & messaging | Decouples with queues/streams; handles duplicates, ordering, backpressure |
| `reliability` | Reliability & failure | Removes single points of failure; designs retries, timeouts, degradation |
| `api` | API & contracts | Designs idempotent, versioned, well-bounded interfaces |
| `security` | Security & abuse | Handles authn/authz, rate limiting, input trust boundaries |
| `observability` | Observability & cost | Knows what to measure and what the design costs to run |

## Modules

| # | Module | Lessons | Challenge(s) | Competencies |
|---|---|---|---|---|
| 1 | Foundations: from one box to many | Latency numbers that matter; vertical vs horizontal; stateless services; back-of-envelope sizing | **Estimate a feed's storage and QPS** (calculation, not canvas) | `scalability` |
| 2 | Load balancing & traffic | L4 vs L7; health checks; sticky sessions; global traffic management | **Design a load-balanced API tier** | `scalability`, `reliability` |
| 3 | Storage engines & data modeling | B-trees vs LSM; SQL vs KV vs document; indexes; sharding keys | **Design a URL shortener at 10k writes/s** | `storage`, `scalability` |
| 4 | Caching | Cache-aside, read-through, write-through; TTL vs invalidation; hot keys; stampede | **Design a product catalog with 99% read traffic** | `caching`, `storage` |
| 5 | Consistency & transactions | CAP in practice; quorums; isolation levels; idempotency; sagas | **Design a wallet with exactly-once transfers** | `consistency`, `api` |
| 6 | Messaging & streaming | Queues vs logs; at-least-once vs exactly-once; ordering; DLQ; backpressure | **Design an order pipeline that survives a 10× spike** | `messaging`, `reliability` |
| 7 | APIs & service boundaries | REST vs gRPC vs events; pagination; versioning; rate limits; gateway | **Design a public API for a payments provider** | `api`, `security` |
| 8 | Reliability engineering | SLIs/SLOs; retries with jitter; circuit breakers; graceful degradation; chaos | **Design a system that degrades instead of failing** | `reliability`, `observability` |
| 9 | Security & abuse | AuthN vs AuthZ; token design; tenant isolation; abuse and DDoS | **Design a multi-tenant document service** | `security`, `api` |
| 10 | Observability & cost | Metrics, logs, traces; cardinality; cost per request; capacity planning | **Cut a system's cost by half without losing SLOs** | `observability`, `reliability` |
| 11 | Case study: social feed | Fan-out on write vs read; ranking; media; hot users | **Design a Twitter-like timeline** | `scalability`, `caching`, `storage` |
| 12 | Case study: real-time | WebSockets vs SSE vs polling; presence; delivery guarantees at scale | **Design a collaborative editor's sync layer** | `messaging`, `consistency`, `reliability` |

## Content rules

- Every lesson: one concept, one worked example, one "where this goes wrong" section, ≤ 8
  minutes of reading.
- Every challenge: functional requirements, non-functional targets (numbers), explicit
  constraints, a rubric the learner can see before submitting, and at least 3 rubric checks
  that a deterministic scorer can evaluate on a graph.
- No challenge depends on a paid service or live credentials.
- Content is versioned with the code; changing a rubric is a `feat` and re-scores nothing
  retroactively (attempts store the rubric version they were scored against).

## Where content lives

```
content/
  modules/01-foundations/module.json
  modules/01-foundations/lessons/01-latency-numbers.mdx
  challenges/url-shortener/challenge.json
  challenges/url-shortener/brief.mdx
```

Schemas are defined in SDL-002 and enforced by `pnpm content:validate` in CI.
