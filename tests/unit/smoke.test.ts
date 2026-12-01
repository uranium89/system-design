import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("foundation", () => {
  it("merges conflicting tailwind classes, keeping the last one", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });

  it("joins conditional classes", () => {
    expect(cn("a", false && "b", "c")).toBe("a c");
  });
});
