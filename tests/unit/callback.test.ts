import { describe, expect, it } from "vitest";

import { safeCallbackUrl } from "@/lib/auth/callback";

describe("safeCallbackUrl", () => {
  it("falls back for absolute URLs", () => {
    expect(safeCallbackUrl("https://evil.example")).toBe("/dashboard");
  });

  it("falls back for protocol-relative URLs", () => {
    expect(safeCallbackUrl("//evil.example")).toBe("/dashboard");
  });

  it("keeps a same-origin relative path", () => {
    expect(safeCallbackUrl("/learn/01")).toBe("/learn/01");
  });

  it("keeps /settings", () => {
    expect(safeCallbackUrl("/settings")).toBe("/settings");
  });

  it("falls back for missing or non-string values", () => {
    expect(safeCallbackUrl(undefined)).toBe("/dashboard");
    expect(safeCallbackUrl(null)).toBe("/dashboard");
    expect(safeCallbackUrl(42)).toBe("/dashboard");
    expect(safeCallbackUrl("")).toBe("/dashboard");
  });

  it("falls back for backslashes and control characters", () => {
    expect(safeCallbackUrl("/\\evil.example")).toBe("/dashboard");
    expect(safeCallbackUrl("/learn\n/../evil")).toBe("/dashboard");
  });
});
