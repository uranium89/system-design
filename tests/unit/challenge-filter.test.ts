import { describe, expect, it } from "vitest";

import { attemptStateFor, filterChallenges } from "@/domain/challenges/filter";
import type { Challenge } from "@/domain/content/types";

const challenge = {
  id: "url-shortener",
  title: "Design a URL shortener",
  difficulty: "core",
  estimatedMinutes: 35,
  competencies: ["storage", "scalability", "api", "reliability"],
  requirements: ["r"],
  targets: [{ label: "l", value: "v" }],
  constraints: ["c"],
  brief: "",
  rubric: { version: "1.0.0", checks: [] },
} satisfies Challenge;

describe("filterChallenges", () => {
  it("returns everything when no filter is set", () => {
    expect(filterChallenges([challenge], { difficulty: "all", competencies: [] })).toHaveLength(1);
  });

  it("filters by difficulty", () => {
    expect(filterChallenges([challenge], { difficulty: "advanced", competencies: [] })).toEqual([]);
    expect(filterChallenges([challenge], { difficulty: "core", competencies: [] })).toHaveLength(1);
  });

  it("requires every selected competency", () => {
    expect(filterChallenges([challenge], { difficulty: "all", competencies: ["storage"] })).toHaveLength(1);
    expect(filterChallenges([challenge], { difficulty: "all", competencies: ["caching"] })).toEqual([]);
    expect(
      filterChallenges([challenge], { difficulty: "all", competencies: ["storage", "api"] }),
    ).toHaveLength(1);
  });
});

describe("attemptStateFor", () => {
  it("is not_started without attempts", () => {
    expect(attemptStateFor([])).toBe("not_started");
  });

  it("is in_progress when a draft exists", () => {
    expect(attemptStateFor([{ status: "scored" }, { status: "draft" }])).toBe("in_progress");
  });

  it("is submitted when attempts exist but none is a draft", () => {
    expect(attemptStateFor([{ status: "scored" }])).toBe("submitted");
  });
});
