"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { setLessonCompleted } from "@/db/repositories/progress";
import { loadCurriculum } from "@/domain/content/load";
import { getCurrentUser } from "@/lib/auth/session";

const inputSchema = z.object({
  lessonId: z.string().min(1),
  completed: z.boolean(),
});

export async function toggleLessonComplete(input: {
  lessonId: string;
  completed: boolean;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthenticated" };

  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const curriculum = await loadCurriculum();
  if (!curriculum.lessonsById.has(parsed.data.lessonId)) {
    return { ok: false, error: "invalid_lesson" };
  }

  await setLessonCompleted(user.id, parsed.data.lessonId, parsed.data.completed);
  revalidatePath("/", "layout");

  return { ok: true };
}
