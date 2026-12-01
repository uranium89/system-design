import { describe, expect, it } from "vitest";

import { summarizeModuleProgress } from "@/domain/progress/module-progress";

describe("summarizeModuleProgress", () => {
  it("reports zero progress for an empty completion set", () => {
    expect(summarizeModuleProgress(["a", "b"], new Set())).toEqual({
      total: 2,
      completed: 0,
      percent: 0,
      isComplete: false,
    });
  });

  it("reports complete when every lesson is done", () => {
    expect(summarizeModuleProgress(["a", "b"], new Set(["a", "b"]))).toEqual({
      total: 2,
      completed: 2,
      percent: 100,
      isComplete: true,
    });
  });

  it("floors the percentage", () => {
    expect(summarizeModuleProgress(["a", "b", "c"], new Set(["a"])).percent).toBe(33);
  });

  it("handles an empty module without dividing by zero", () => {
    expect(summarizeModuleProgress([], new Set())).toEqual({
      total: 0,
      completed: 0,
      percent: 0,
      isComplete: false,
    });
  });

  it("ignores completed ids that are not in the module", () => {
    expect(summarizeModuleProgress(["a"], new Set(["a", "other"])).completed).toBe(1);
  });
});
