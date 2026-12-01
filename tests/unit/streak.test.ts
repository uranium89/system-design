import { describe, expect, it } from "vitest";

import { computeStreak } from "@/domain/progress/streak";

describe("computeStreak", () => {
  it("counts a single day that is today", () => {
    expect(computeStreak(["2026-01-01"], "2026-01-01")).toEqual({ current: 1, longest: 1 });
  });

  it("still counts a streak that ended yesterday", () => {
    expect(computeStreak(["2026-01-01", "2026-01-02"], "2026-01-03")).toEqual({
      current: 2,
      longest: 2,
    });
  });

  it("breaks the current streak after a full missed day but keeps the longest", () => {
    expect(computeStreak(["2026-01-01", "2026-01-02"], "2026-01-04")).toEqual({
      current: 0,
      longest: 2,
    });
  });

  it("returns zero for no dates", () => {
    expect(computeStreak([], "2026-01-04")).toEqual({ current: 0, longest: 0 });
  });

  it("ignores duplicates and unsorted input", () => {
    expect(
      computeStreak(["2026-01-03", "2026-01-01", "2026-01-02", "2026-01-02"], "2026-01-03"),
    ).toEqual({ current: 3, longest: 3 });
  });

  it("computes the longest run across separated ranges", () => {
    expect(
      computeStreak(
        ["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-10", "2026-01-11"],
        "2026-01-03",
      ),
    ).toEqual({ current: 3, longest: 3 });
  });

  it("ignores invalid dates", () => {
    expect(computeStreak(["not-a-date", "2026-01-01"], "2026-01-01")).toEqual({
      current: 1,
      longest: 1,
    });
  });
});
