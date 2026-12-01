import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/db/repositories/attempts", () => ({ getAttemptById: vi.fn() }));
vi.mock("@/db/repositories/shares", () => ({
  createShare: vi.fn(),
  revokeShare: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ host: "localhost:3000", "x-forwarded-proto": "http" })),
}));

import { createShareLink, revokeShareLink } from "@/app/challenges/actions";
import { getAttemptById, type AttemptRow } from "@/db/repositories/attempts";
import { createShare, revokeShare } from "@/db/repositories/shares";
import { getCurrentUser } from "@/lib/auth/session";

const user = {
  id: "user-1",
  name: "Ada",
  email: "ada@example.test",
  image: null,
  profile: { displayName: "Ada", targetRole: "interview" as const, weeklyGoalMinutes: 60 },
};

function attempt(overrides: Partial<AttemptRow> = {}): AttemptRow {
  return {
    id: "attempt-1",
    userId: "user-1",
    challengeId: "url-shortener",
    rubricVersion: "1.0.0",
    status: "scored",
    graph: {},
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    submittedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue(user);
  vi.mocked(getAttemptById).mockResolvedValue(attempt());
  vi.mocked(createShare).mockResolvedValue({
    id: "share-1",
    attemptId: "attempt-1",
    token: "a".repeat(43),
    createdAt: "2026-01-01T00:00:00.000Z",
    revokedAt: null,
  });
});

describe("createShareLink", () => {
  it("refuses an unscored attempt and writes nothing", async () => {
    vi.mocked(getAttemptById).mockResolvedValue(attempt({ status: "draft" }));
    await expect(createShareLink({ attemptId: "attempt-1" })).resolves.toEqual({
      ok: false,
      error: "not_scored",
    });
    expect(createShare).not.toHaveBeenCalled();
  });

  it("refuses another user's attempt", async () => {
    vi.mocked(getAttemptById).mockResolvedValue(attempt({ userId: "someone-else" }));
    await expect(createShareLink({ attemptId: "attempt-1" })).resolves.toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(createShare).not.toHaveBeenCalled();
  });

  it("returns an absolute URL for a scored attempt", async () => {
    await expect(createShareLink({ attemptId: "attempt-1" })).resolves.toEqual({
      ok: true,
      url: `http://localhost:3000/s/${"a".repeat(43)}`,
    });
  });
});

describe("revokeShareLink", () => {
  it("revokes the owner's share", async () => {
    await expect(revokeShareLink({ attemptId: "attempt-1" })).resolves.toEqual({ ok: true });
    expect(revokeShare).toHaveBeenCalledWith("attempt-1");
  });
});
