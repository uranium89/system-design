import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/db/repositories/attempts", () => ({
  getAttemptById: vi.fn(),
  saveDraftGraph: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { getAttemptForEditing, saveGraph } from "@/app/challenges/actions";
import { getAttemptById, saveDraftGraph, type AttemptRow } from "@/db/repositories/attempts";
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
    status: "draft",
    graph: {},
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    submittedAt: null,
    ...overrides,
  };
}

function validGraph() {
  return {
    version: 1,
    nodes: [{ id: randomUUID(), kind: "service", label: "Service", position: { x: 0, y: 0 } }],
    edges: [],
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue(user);
  vi.mocked(getAttemptById).mockResolvedValue(attempt());
  vi.mocked(saveDraftGraph).mockResolvedValue("2026-01-02T10:00:00.000Z");
});

describe("saveGraph", () => {
  it("rejects another user's attempt without writing", async () => {
    vi.mocked(getAttemptById).mockResolvedValue(attempt({ userId: "someone-else" }));

    await expect(saveGraph({ attemptId: "attempt-1", graph: validGraph() })).resolves.toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(saveDraftGraph).not.toHaveBeenCalled();
  });

  it("rejects a submitted attempt with conflict", async () => {
    vi.mocked(getAttemptById).mockResolvedValue(attempt({ status: "submitted" }));

    await expect(saveGraph({ attemptId: "attempt-1", graph: validGraph() })).resolves.toEqual({
      ok: false,
      error: "conflict",
    });
    expect(saveDraftGraph).not.toHaveBeenCalled();
  });

  it("rejects an invalid graph", async () => {
    await expect(
      saveGraph({ attemptId: "attempt-1", graph: { version: 1, nodes: [], edges: [{ id: "x" }] } }),
    ).resolves.toEqual({ ok: false, error: "invalid" });
    expect(saveDraftGraph).not.toHaveBeenCalled();
  });

  it("saves a valid graph", async () => {
    await expect(saveGraph({ attemptId: "attempt-1", graph: validGraph() })).resolves.toEqual({
      ok: true,
      savedAt: "2026-01-02T10:00:00.000Z",
    });
    expect(saveDraftGraph).toHaveBeenCalledOnce();
  });
});

describe("getAttemptForEditing", () => {
  it("treats an empty stored graph as an empty design", async () => {
    await expect(getAttemptForEditing({ attemptId: "attempt-1" })).resolves.toEqual({
      ok: true,
      attempt: { id: "attempt-1", challengeId: "url-shortener", graph: { version: 1, nodes: [], edges: [] }, status: "draft" },
    });
  });

  it("hides another user's attempt", async () => {
    vi.mocked(getAttemptById).mockResolvedValue(attempt({ userId: "someone-else" }));
    await expect(getAttemptForEditing({ attemptId: "attempt-1" })).resolves.toEqual({
      ok: false,
      error: "forbidden",
    });
  });
});
