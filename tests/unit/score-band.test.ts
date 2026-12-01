import { describe, expect, it } from "vitest";

import { scoreBand } from "@/domain/scoring/band";

describe("scoreBand", () => {
  it("maps every boundary exactly", () => {
    expect(scoreBand(0)).toBe("Foundation");
    expect(scoreBand(39)).toBe("Foundation");
    expect(scoreBand(40)).toBe("Practicing");
    expect(scoreBand(69)).toBe("Practicing");
    expect(scoreBand(70)).toBe("Interview ready");
    expect(scoreBand(84)).toBe("Interview ready");
    expect(scoreBand(85)).toBe("Strong");
    expect(scoreBand(100)).toBe("Strong");
  });
});
