import { describe, expect, it } from "vitest";

import { isValidShareToken, newShareToken } from "@/domain/share/token";

describe("share tokens", () => {
  it("creates 43 URL-safe characters", () => {
    const token = newShareToken();
    expect(token).toHaveLength(43);
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("creates 1000 distinct tokens", () => {
    const tokens = new Set(Array.from({ length: 1000 }, () => newShareToken()));
    expect(tokens.size).toBe(1000);
  });

  it("rejects short, padded and base64-standard tokens", () => {
    expect(isValidShareToken("x")).toBe(false);
    expect(isValidShareToken("a".repeat(43) + "=")).toBe(false);
    expect(isValidShareToken("+".repeat(43))).toBe(false);
    expect(isValidShareToken("/".repeat(43))).toBe(false);
    expect(isValidShareToken("a".repeat(43))).toBe(true);
  });
});
