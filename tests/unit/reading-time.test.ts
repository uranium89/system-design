import { describe, expect, it } from "vitest";

import { readingTimeMinutes } from "@/lib/content/reading-time";

function words(count: number): string {
  return Array.from({ length: count }, () => "word").join(" ");
}

describe("readingTimeMinutes", () => {
  it("returns 1 for a single word", () => {
    expect(readingTimeMinutes("word")).toBe(1);
  });

  it("returns 1 for exactly 200 words", () => {
    expect(readingTimeMinutes(words(200))).toBe(1);
  });

  it("returns 2 for 201 words", () => {
    expect(readingTimeMinutes(words(201))).toBe(2);
  });

  it("returns 5 for 1000 words", () => {
    expect(readingTimeMinutes(words(1000))).toBe(5);
  });

  it("never returns less than one minute for empty content", () => {
    expect(readingTimeMinutes("")).toBe(1);
  });
});
