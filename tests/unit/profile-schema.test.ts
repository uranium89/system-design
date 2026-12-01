import { describe, expect, it } from "vitest";

import { profileInputSchema } from "@/lib/auth/profile-schema";

const valid = {
  displayName: "Ada Lovelace",
  targetRole: "growth",
  weeklyGoalMinutes: "90",
};

describe("profileInputSchema", () => {
  it("accepts a valid profile and coerces the weekly goal", () => {
    const parsed = profileInputSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.weeklyGoalMinutes).toBe(90);
  });

  it("rejects a weekly goal below 15 minutes", () => {
    const parsed = profileInputSchema.safeParse({ ...valid, weeklyGoalMinutes: "10" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors.weeklyGoalMinutes?.[0]).toContain("at least 15");
    }
  });

  it("rejects a weekly goal that is not a multiple of 15", () => {
    const parsed = profileInputSchema.safeParse({ ...valid, weeklyGoalMinutes: "20" });
    expect(parsed.success).toBe(false);
  });

  it("rejects a 120-character display name and names the limit", () => {
    const parsed = profileInputSchema.safeParse({ ...valid, displayName: "a".repeat(120) });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors.displayName?.[0]).toContain("80");
    }
  });

  it("rejects an unknown target role", () => {
    const parsed = profileInputSchema.safeParse({ ...valid, targetRole: "manager" });
    expect(parsed.success).toBe(false);
  });
});
