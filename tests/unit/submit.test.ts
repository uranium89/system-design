import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/db/repositories/attempts", () => ({
  getAttemptById: vi.fn(),
  findDraftAttempt: vi.fn(),
  createDraftAttempt: vi.fn(),
}));
vi.mock("@/db/repositories/scores", () => ({ finalizeAttemptScore: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { startRetry, submitAttempt } from "@/app/challenges/actions";
import {
  createDraftAttempt,
  findDraftAttempt,
  getAttemptById,
  type AttemptRow,
} from "@/db/repositories/attempts";
import { finalizeAttemptScore } from "@/db/repositories/scores";
import { getCurrentUser } from "@/lib/auth/session";

const user = {
  id: "user-1",
  name: "Ada",
  email: "ada@example.test",
  image: null,
  profile: { displayName: "Ada", targetRole: "interview" as const, weeklyGoalMinutes: 60 },
};

function design() {
  return {
    version: 1,
    nodes: [
      { id: randomUUID(), kind: "gateway", label: "Gateway", position: { x: 0, y: 0 } },
      { id: randomUUID(), kind: "service", label: "Service", position: { x: 1, y: 1 } },
      { id: randomUUID(), kind: "cache", label: "Cache", position: { x: 2, y: 2 } },
      { id: randomUUID(), kind: "database", label: "Database", position: { x: 3, y: 3 } },
    ],
    edges: [],
  };
}

function attempt(overrides: Partial<AttemptRow> = {}): AttemptRow {
  return {
    id: "attempt-1",
    userId: "user-1",
    challengeId: "url-shortener",
    rubricVersion: "1.0.0",
    status: "draft",
    graph: design(),
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    submittedAt: null,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue(user);
  vi.mocked(getAttemptById).mockResolvedValue(attempt());
  vi.mocked(finalizeAttemptScore).mockResolvedValue(true);
  vi.mocked(findDraftAttempt).mockResolvedValue(null);
  vi.mocked(createDraftAttempt).mockResolvedValue(attempt({ id: "attempt-new" }));
});

describe("submitAttempt", () => {
  it("rejects an unauthenticated caller", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    await expect(submitAttempt({ attemptId: "attempt-1" })).resolves.toEqual({
      ok: false,
      error: "unauthenticated",
    });
  });

  it("rejects another user's attempt", async () => {
    vi.mocked(getAttemptById).mockResolvedValue(attempt({ userId: "someone-else" }));
    await expect(submitAttempt({ attemptId: "attempt-1" })).resolves.toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(finalizeAttemptScore).not.toHaveBeenCalled();
  });

  it("rejects an attempt that is no longer a draft", async () => {
    vi.mocked(getAttemptById).mockResolvedValue(attempt({ status: "scored" }));
    await expect(submitAttempt({ attemptId: "attempt-1" })).resolves.toEqual({
      ok: false,
      error: "conflict",
    });
  });

  it("rejects an empty design and writes nothing", async () => {
    vi.mocked(getAttemptById).mockResolvedValue(
      attempt({ graph: { version: 1, nodes: [], edges: [] } }),
    );
    await expect(submitAttempt({ attemptId: "attempt-1" })).resolves.toEqual({
      ok: false,
      error: "empty_design",
    });
    expect(finalizeAttemptScore).not.toHaveBeenCalled();
  });

  it("rejects a rubric version that is no longer in content", async () => {
    vi.mocked(getAttemptById).mockResolvedValue(attempt({ rubricVersion: "0.9.0" }));
    await expect(submitAttempt({ attemptId: "attempt-1" })).resolves.toEqual({
      ok: false,
      error: "invalid",
    });
    expect(finalizeAttemptScore).not.toHaveBeenCalled();
  });

  it("scores a valid design and stores the result once", async () => {
    const result = await submitAttempt({ attemptId: "attempt-1" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.scoreTotal).toBeGreaterThan(0);

    expect(finalizeAttemptScore).toHaveBeenCalledOnce();
    expect(finalizeAttemptScore).toHaveBeenCalledWith(
      expect.objectContaining({ attemptId: "attempt-1", maxTotal: 100 }),
    );
  });

  it("reports conflict when the transaction loses the race", async () => {
    vi.mocked(finalizeAttemptScore).mockResolvedValue(false);
    await expect(submitAttempt({ attemptId: "attempt-1" })).resolves.toEqual({
      ok: false,
      error: "conflict",
    });
  });
});

describe("startRetry", () => {
  it("returns an existing draft instead of creating another", async () => {
    vi.mocked(findDraftAttempt).mockResolvedValue(attempt({ id: "draft-existing" }));
    await expect(startRetry({ attemptId: "attempt-1" })).resolves.toEqual({
      ok: true,
      attemptId: "draft-existing",
    });
    expect(createDraftAttempt).not.toHaveBeenCalled();
  });

  it("creates a new draft with the current rubric version", async () => {
    await expect(startRetry({ attemptId: "attempt-1" })).resolves.toEqual({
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
