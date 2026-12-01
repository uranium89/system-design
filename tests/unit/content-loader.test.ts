import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { loadCurriculum, resetCurriculumCache } from "@/domain/content/load";
import { ContentValidationError } from "@/domain/content/validate";

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  return { ...actual, readFile: vi.fn(actual.readFile) };
});

const roots: string[] = [];

const moduleJson = {
  id: "01-foundations",
  order: 1,
  title: "Foundations",
  summary: "The basics.",
  competencies: ["scalability"],
};

const challengeJson = {
  id: "url-shortener",
  title: "URL shortener",
  difficulty: "core",
  estimatedMinutes: 30,
  competencies: ["storage"],
  requirements: ["Serve redirects"],
  targets: [{ label: "Peak", value: "10k rps" }],
  constraints: ["No third party"],
  rubric: {
    version: "1.0.0",
    checks: [
      {
        id: "has-cache",
        kind: "requires-node",
        points: 50,
        description: "Cache hot reads.",
        nodeKind: "cache",
        minCount: 1,
      },
      {
        id: "no-external",
        kind: "forbids-node",
        points: 50,
        description: "No third party on the hot path.",
        nodeKind: "external",
      },
    ],
  },
};

function lesson(order: number, title: string, extra = ""): string {
  return `---
order: ${order}
title: "${title}"
summary: "A lesson."
minutes: 5
competencies: ["caching"]
${extra}---

## Body

Text.
`;
}

function baseline(): Record<string, string> {
  return {
    "content/modules/01-foundations/module.json": JSON.stringify(moduleJson, null, 2),
    "content/modules/01-foundations/lessons/01-latency.mdx": lesson(2, "Latency"),
    "content/modules/01-foundations/lessons/02-capacity.mdx": lesson(1, "Capacity"),
    "content/challenges/url-shortener/challenge.json": JSON.stringify(challengeJson, null, 2),
    "content/challenges/url-shortener/brief.mdx": "## Brief\n",
  };
}

async function makeRoot(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), "sdl-content-"));
  roots.push(root);
  for (const [relative, contents] of Object.entries(files)) {
    const absolute = path.join(root, relative);
    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(absolute, contents, "utf8");
  }
  return root;
}

async function loadError(root: string): Promise<ContentValidationError> {
  try {
    await loadCurriculum(root);
  } catch (error) {
    if (error instanceof ContentValidationError) return error;
    throw error;
  }
  throw new Error("expected ContentValidationError, but loading succeeded");
}

afterEach(async () => {
  resetCurriculumCache();
  vi.mocked(fs.readFile).mockClear();
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

describe("loadCurriculum", () => {
  it("loads a valid curriculum and sorts lessons by order, not filename", async () => {
    const root = await makeRoot(baseline());
    const curriculum = await loadCurriculum(root);

    expect(curriculum.modules).toHaveLength(1);
    expect(curriculum.modules[0]?.lessons.map((item) => item.title)).toEqual([
      "Capacity",
      "Latency",
    ]);
    expect(curriculum.lessonsById.get("01-foundations/01-latency")?.order).toBe(2);
    expect(curriculum.challengeById.get("url-shortener")?.rubric.checks).toHaveLength(2);
    expect(curriculum.competencies).toHaveLength(9);
  });

  it("reports a missing required field with the file and field path", async () => {
    const files = baseline();
    const withoutTitle: Record<string, unknown> = { ...moduleJson };
    delete withoutTitle.title;
    files["content/modules/01-foundations/module.json"] = JSON.stringify(withoutTitle);

    const error = await loadError(await makeRoot(files));

    expect(error.errors.some((issue) => issue.path === "title")).toBe(true);
    expect(error.errors.some((issue) => issue.file.endsWith("module.json"))).toBe(true);
  });

  it("rejects an unknown competency id", async () => {
    const files = baseline();
    files["content/modules/01-foundations/lessons/01-latency.mdx"] = `---
order: 2
title: "Latency"
summary: "A lesson."
minutes: 5
competencies: ["quantum"]
---

Body.
`;

    const error = await loadError(await makeRoot(files));

    expect(error.errors.some((issue) => issue.path === "competencies.0")).toBe(true);
  });

  it("rejects a rubric whose points total 99 and names the challenge and total", async () => {
    const files = baseline();
    files["content/challenges/url-shortener/challenge.json"] = JSON.stringify({
      ...challengeJson,
      rubric: {
        ...challengeJson.rubric,
        checks: [
          { ...challengeJson.rubric.checks[0], points: 49 },
          challengeJson.rubric.checks[1],
        ],
      },
    });

    const error = await loadError(await makeRoot(files));
    const issue = error.errors.find((item) => item.path === "rubric.checks");

    expect(issue?.message).toContain("99");
    expect(issue?.message).toContain("url-shortener");
  });

  it("rejects a duplicate challenge id and lists both files", async () => {
    const files = baseline();
    files["content/challenges/url-shortener-copy/challenge.json"] = JSON.stringify(challengeJson);

    const error = await loadError(await makeRoot(files));
    const issue = error.errors.find((item) => item.message.includes("Duplicate challenge id"));

    expect(issue).toBeDefined();
    expect(issue?.message).toContain("url-shortener");
    expect(issue?.message).toContain("url-shortener-copy");
  });

  it("rejects a lesson that references an unknown module", async () => {
    const files = baseline();
    files["content/modules/01-foundations/lessons/01-latency.mdx"] = lesson(
      2,
      "Latency",
      'moduleId: "99-missing"\n',
    );

    const error = await loadError(await makeRoot(files));

    expect(error.errors.some((issue) => issue.message.includes('unknown module "99-missing"'))).toBe(
      true,
    );
  });

  it("reports exactly one error per duplicated lesson order, with both file paths", async () => {
    const files = baseline();
    files["content/modules/01-foundations/lessons/02-capacity.mdx"] = lesson(2, "Capacity");

    const error = await loadError(await makeRoot(files));
    const duplicates = error.errors.filter((issue) => issue.path === "order");

    expect(duplicates).toHaveLength(1);
    expect(duplicates[0]?.message).toContain("01-latency.mdx");
    expect(duplicates[0]?.message).toContain("02-capacity.mdx");
  });

  it("reads the filesystem once for two consecutive loads", async () => {
    const root = await makeRoot(baseline());
    const readFileMock = vi.mocked(fs.readFile);
    readFileMock.mockClear();

    await loadCurriculum(root);
    const readsAfterFirst = readFileMock.mock.calls.length;
    expect(readsAfterFirst).toBeGreaterThan(0);

    await loadCurriculum(root);

    expect(readFileMock.mock.calls.length).toBe(readsAfterFirst);
    expect(await readFile(path.join(root, "content/challenges/url-shortener/brief.mdx"), "utf8")).toBe(
      "## Brief\n",
    );
  });

  it("does not cache a failed load, so a fix is picked up on the next call", async () => {
    const files = baseline();
    files["content/modules/01-foundations/module.json"] = JSON.stringify({ ...moduleJson, title: "" });
    const root = await makeRoot(files);

    await loadError(root);

    files["content/modules/01-foundations/module.json"] = JSON.stringify(moduleJson);
    await writeFile(
      path.join(root, "content/modules/01-foundations/module.json"),
      JSON.stringify(moduleJson),
      "utf8",
    );

    await expect(loadCurriculum(root)).resolves.toBeDefined();
  });
});
