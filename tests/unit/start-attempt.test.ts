import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/db/repositories/attempts", () => ({
  findDraftAttempt: vi.fn(),
  createDraftAttempt: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { startAttempt } from "@/app/challenges/actions";
import { createDraftAttempt, findDraftAttempt, type AttemptRow } from "@/db/repositories/attempts";
import { getCurrentUser } from "@/lib/auth/session";

const user = {
  id: "user-1",
  name: "Ada",
  email: "ada@example.test",
  image: null,
  profile: { displayName: "Ada", targetRole: "interview" as const, weeklyGoalMinutes: 60 },
};

function attempt(id: string): AttemptRow {
  return {
    id,
    userId: "user-1",
    challengeId: "url-shortener",
    rubricVersion: "1.0.0",
    status: "draft",
    graph: {},
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    submittedAt: null,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue(user);
  vi.mocked(findDraftAttempt).mockResolvedValue(null);
  vi.mocked(createDraftAttempt).mockResolvedValue(attempt("attempt-new"));
});

describe("startAttempt", () => {
  it("rejects an unauthenticated caller", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    await expect(startAttempt({ challengeId: "url-shortener" })).resolves.toEqual({
      ok: false,
      error: "unauthenticated",
    });
    expect(createDraftAttempt).not.toHaveBeenCalled();
  });

  it("rejects an unknown challenge", async () => {
    await expect(startAttempt({ challengeId: "nope" })).resolves.toEqual({
      ok: false,
      error: "not_found",
    });
    expect(createDraftAttempt).not.toHaveBeenCalled();
  });

  it("returns the existing draft instead of creating a second one", async () => {
    vi.mocked(findDraftAttempt).mockResolvedValue(attempt("attempt-existing"));

    await expect(startAttempt({ challengeId: "url-shortener" })).resolves.toEqual({
      ok: true,
      attemptId: "attempt-existing",
    });
    expect(createDraftAttempt).not.toHaveBeenCalled();
  });

  it("creates a draft with the challenge rubric version", async () => {
    await expect(startAttempt({ challengeId: "url-shortener" })).resolves.toEqual({
      ok: true,
      attemptId: "attempt-new",
    });
    expect(createDraftAttempt).toHaveBeenCalledWith({
      userId: "user-1",
      challengeId: "url-shortener",
      rubricVersion: "1.0.0",
    });
  });
});
