import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/db/repositories/progress", () => ({ setLessonCompleted: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { toggleLessonComplete } from "@/app/learn/actions";
import { setLessonCompleted } from "@/db/repositories/progress";
import { getCurrentUser } from "@/lib/auth/session";

const user = {
  id: "user-1",
  name: "Ada",
  email: "ada@example.test",
  image: null,
  profile: { displayName: "Ada", targetRole: "interview" as const, weeklyGoalMinutes: 60 },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue(user);
});

describe("toggleLessonComplete", () => {
  it("rejects an unauthenticated caller and writes nothing", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);

    await expect(toggleLessonComplete({ lessonId: "01-foundations/01-latency-numbers", completed: true })).resolves.toEqual({
      ok: false,
      error: "unauthenticated",
    });
    expect(setLessonCompleted).not.toHaveBeenCalled();
  });

  it("rejects an unknown lesson id and writes nothing", async () => {
    await expect(toggleLessonComplete({ lessonId: "not-real", completed: true })).resolves.toEqual({
      ok: false,
      error: "invalid_lesson",
    });
    expect(setLessonCompleted).not.toHaveBeenCalled();
  });

  it("rejects malformed input", async () => {
    await expect(
      toggleLessonComplete({ lessonId: "01-foundations/01-latency-numbers", completed: "yes" as unknown as boolean }),
    ).resolves.toEqual({ ok: false, error: "invalid" });
    expect(setLessonCompleted).not.toHaveBeenCalled();
  });

  it("writes a valid completion for the current user", async () => {
    await expect(
      toggleLessonComplete({ lessonId: "01-foundations/01-latency-numbers", completed: true }),
    ).resolves.toEqual({ ok: true });
    expect(setLessonCompleted).toHaveBeenCalledWith(
      "user-1",
      "01-foundations/01-latency-numbers",
      true,
    );
  });
});
