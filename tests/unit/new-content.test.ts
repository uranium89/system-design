import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { loadCurriculum } from "@/domain/content/load";
import type { Challenge } from "@/domain/content/types";

import { ContentScaffoldError, scaffold } from "../../scripts/new-content";
import { lintRubric } from "../../scripts/rubric-lint";

const roots: string[] = [];

async function makeRoot(files: Record<string, string> = {}): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), "sdl-authoring-"));
  roots.push(root);
  for (const [relative, contents] of Object.entries(files)) {
    const absolute = path.join(root, relative);
    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(absolute, contents, "utf8");
  }
  return root;
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

function challenge(overrides: Partial<Challenge> = {}): Challenge {
  return {
    id: "demo",
    title: "Demo",
    difficulty: "intro",
    estimatedMinutes: 20,
    competencies: ["api"],
    requirements: ["r"],
    targets: [{ label: "l", value: "v" }],
    constraints: ["c"],
    brief: "",
    rubric: {
      version: "1.0.0",
      checks: [
        { id: "a", kind: "requires-node", points: 40, description: "Provide a service.", nodeKind: "service", minCount: 1 },
        { id: "b", kind: "requires-node", points: 30, description: "Cache the hot path.", nodeKind: "cache", minCount: 1 },
        { id: "c", kind: "forbids-node", points: 30, description: "No third-party redirector.", nodeKind: "external" },
      ],
    },
    ...overrides,
  };
}

describe("scaffold", () => {
  it("creates a challenge that passes content validation", async () => {
    const root = await makeRoot();
    const { created } = await scaffold("challenge", "my-test", root);

    expect(created).toHaveLength(2);
    const curriculum = await loadCurriculum(root);
    expect(curriculum.challenges.map((item) => item.id)).toEqual(["my-test"]);
  });

  it("refuses to overwrite an existing slug", async () => {
    const root = await makeRoot();
    await scaffold("challenge", "my-test", root);

    await expect(scaffold("challenge", "my-test", root)).rejects.toBeInstanceOf(ContentScaffoldError);
    await expect(scaffold("challenge", "my-test", root)).rejects.toThrow(/already exists/);
  });

  it("rejects an invalid slug with the slug rule", async () => {
    const root = await makeRoot();
    await expect(scaffold("challenge", "Bad Slug!", root)).rejects.toThrow(/lowercase letters/);
  });

  it("sets a module order to max + 1", async () => {
    const root = await makeRoot({
      "content/modules/04-existing/module.json": JSON.stringify({
        id: "04-existing",
        order: 4,
        title: "Existing",
        summary: "x",
        competencies: ["api"],
      }),
    });

    const { created } = await scaffold("module", "13-new-topic", root);
    expect(created).toHaveLength(2);

    const moduleJson = JSON.parse(
      await readFile(path.join(root, "content/modules/13-new-topic/module.json"), "utf8"),
    ) as { order: number };
    expect(moduleJson.order).toBe(5);
  });
});

describe("lintRubric", () => {
  it("accepts the shipped url-shortener rubric", async () => {
    const curriculum = await loadCurriculum();
    const shipped = curriculum.challengeById.get("url-shortener");
    if (!shipped) throw new Error("missing sample challenge");
    expect(lintRubric(shipped)).toEqual({ errors: [], warnings: [] });
  });

  it("errors when the total is not 100 and names the challenge", () => {
    const broken = challenge();
    broken.rubric.checks[0]!.points = 30;
    const result = lintRubric(broken);
    expect(result.errors.some((error) => error.includes("demo") && error.includes("90"))).toBe(true);
  });

  it("errors with fewer than 3 checks", () => {
    const result = lintRubric(
      challenge({
        rubric: {
          version: "1.0.0",
          checks: [
            { id: "a", kind: "requires-node", points: 50, description: "Provide a service.", nodeKind: "service", minCount: 1 },
            { id: "b", kind: "forbids-node", points: 50, description: "No third party.", nodeKind: "external" },
          ],
        },
      }),
    );
    expect(result.errors.some((error) => error.includes("at least 3 checks"))).toBe(true);
  });

  it("errors on a duplicate check id", () => {
    const broken = challenge();
    broken.rubric.checks[1] = { ...broken.rubric.checks[1]!, id: "a" };
    expect(lintRubric(broken).errors.some((error) => error.includes('duplicate check id "a"'))).toBe(true);
  });

  it("warns, but does not error, when there is no forbids-node check", () => {
    const result = lintRubric(
      challenge({
        rubric: {
          version: "1.0.0",
          checks: [
            { id: "a", kind: "requires-node", points: 40, description: "Provide a service.", nodeKind: "service", minCount: 1 },
            { id: "b", kind: "requires-node", points: 30, description: "Cache the hot path.", nodeKind: "cache", minCount: 1 },
            { id: "c", kind: "requires-node", points: 30, description: "Persist the mapping.", nodeKind: "database", minCount: 1 },
          ],
        },
      }),
    );
    expect(result.errors).toEqual([]);
    expect(result.warnings.some((warning) => warning.includes("forbids-node"))).toBe(true);
  });

  it("warns about a short description", () => {
    const broken = challenge();
    broken.rubric.checks[0] = { ...broken.rubric.checks[0]!, description: "short" };
    expect(lintRubric(broken).warnings.some((warning) => warning.includes("very short"))).toBe(true);
  });
});
