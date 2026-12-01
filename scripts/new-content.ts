import { access, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const SLUG_RULE =
  "Slug must be 2-40 characters of lowercase letters, digits and single hyphens (a-z0-9-), e.g. url-shortener.";

export class ContentScaffoldError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContentScaffoldError";
  }
}

export function isValidSlug(slug: string): boolean {
  return slug.length >= 2 && slug.length <= 40 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
}

function titleCase(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

async function pathExists(target: string): Promise<boolean> {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

async function nextModuleOrder(contentDir: string): Promise<number> {
  const modulesDir = path.join(contentDir, "modules");
  let names: string[] = [];
  try {
    const entries = await readdir(modulesDir, { withFileTypes: true });
    names = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch {
    return 1;
  }

  let max = 0;
  for (const name of names) {
    try {
      const raw = JSON.parse(
        await readFile(path.join(modulesDir, name, "module.json"), "utf8"),
      ) as { order?: unknown };
      if (typeof raw.order === "number" && Number.isInteger(raw.order)) {
        max = Math.max(max, raw.order);
      }
    } catch {
      // A broken module is reported by content:validate, not by the scaffolder.
    }
  }
  return max + 1;
}

async function scaffoldModule(
  slug: string,
  contentDir: string,
  rootDir: string,
): Promise<{ created: string[] }> {
  const moduleDir = path.join(contentDir, "modules", slug);
  if (await pathExists(moduleDir)) {
    throw new ContentScaffoldError(`Module "${slug}" already exists.`);
  }

  const order = await nextModuleOrder(contentDir);
  const title = titleCase(slug);
  const moduleFile = path.join(moduleDir, "module.json");
  const lessonFile = path.join(moduleDir, "lessons", "01-placeholder.mdx");

  await mkdir(path.dirname(lessonFile), { recursive: true });
  await writeFile(
    moduleFile,
    `${JSON.stringify(
      {
        id: slug,
        order,
        title,
        summary: "Replace this summary with what the module teaches.",
        competencies: ["scalability"],
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
  await writeFile(
    lessonFile,
    `---
order: 1
title: "Placeholder lesson"
summary: "Replace this placeholder with the first real lesson."
minutes: 5
competencies: ["scalability"]
---

## Replace this heading

Write the lesson body here.
`,
    "utf8",
  );

  return {
    created: [path.relative(rootDir, moduleFile), path.relative(rootDir, lessonFile)],
  };
}

async function scaffoldChallenge(
  slug: string,
  contentDir: string,
  rootDir: string,
): Promise<{ created: string[] }> {
  const challengeDir = path.join(contentDir, "challenges", slug);
  if (await pathExists(challengeDir)) {
    throw new ContentScaffoldError(`Challenge "${slug}" already exists.`);
  }

  const title = titleCase(slug);
  const challengeFile = path.join(challengeDir, "challenge.json");
  const briefFile = path.join(challengeDir, "brief.mdx");

  await mkdir(challengeDir, { recursive: true });
  await writeFile(
    challengeFile,
    `${JSON.stringify(
      {
        id: slug,
        title,
        difficulty: "intro",
        estimatedMinutes: 20,
        competencies: ["api"],
        requirements: ["Describe the first functional requirement."],
        targets: [{ label: "Peak throughput", value: "1,000 requests / second" }],
        constraints: ["Describe one hard constraint."],
        rubric: {
          version: "1.0.0",
          checks: [
            {
              id: "core-service",
              kind: "requires-node",
              points: 40,
              description: "Provide a service that owns the core workflow.",
              nodeKind: "service",
              minCount: 1,
            },
            {
              id: "hot-cache",
              kind: "requires-node",
              points: 30,
              description: "Cache the hot read path.",
              nodeKind: "cache",
              minCount: 1,
            },
            {
              id: "no-third-party",
              kind: "forbids-node",
              points: 30,
              description: "Do not depend on a third-party service on the hot path.",
              nodeKind: "external",
            },
          ],
        },
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
  await writeFile(
    briefFile,
    `## The product

Describe what the learner is building in two or three sentences.

## What makes it interesting

Name the tension: reads versus writes, consistency versus latency, cost versus freshness.

## How you will be scored

Every rubric check is pass or fail, and the rubric is shown with the brief.
`,
    "utf8",
  );

  return {
    created: [path.relative(rootDir, challengeFile), path.relative(rootDir, briefFile)],
  };
}

export async function scaffold(
  kind: "module" | "challenge",
  slug: string,
  rootDir: string,
): Promise<{ created: string[] }> {
  if (!isValidSlug(slug)) {
    throw new ContentScaffoldError(`Invalid slug "${slug}". ${SLUG_RULE}`);
  }

  const contentDir = path.join(rootDir, "content");
  return kind === "module"
    ? scaffoldModule(slug, contentDir, rootDir)
    : scaffoldChallenge(slug, contentDir, rootDir);
}

async function main(): Promise<void> {
  const [kind, slug] = process.argv.slice(2);

  if ((kind !== "module" && kind !== "challenge") || !slug) {
    console.error("Usage: pnpm content:new <module|challenge> <slug>");
    process.exitCode = 1;
    return;
  }

  try {
    const { created } = await scaffold(kind, slug, process.cwd());
    console.log(`Created ${created.length} file${created.length === 1 ? "" : "s"}:`);
    for (const file of created) console.log(`  ${file}`);
    console.log("Next: run pnpm content:validate.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main();
}
