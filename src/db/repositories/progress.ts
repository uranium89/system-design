import { and, desc, eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { lessonProgress } from "@/db/schema";

export async function listCompletedLessonIds(userId: string): Promise<Set<string>> {
  const rows = await getDb()
    .select({ lessonId: lessonProgress.lessonId })
    .from(lessonProgress)
    .where(eq(lessonProgress.userId, userId));

  return new Set(rows.map((row) => row.lessonId));
}

/** Idempotent: completing twice keeps the original completed_at. */
export async function setLessonCompleted(
  userId: string,
  lessonId: string,
  completed: boolean,
): Promise<void> {
  const db = getDb();

  if (completed) {
    await db
      .insert(lessonProgress)
      .values({ userId, lessonId })
      .onConflictDoNothing({ target: [lessonProgress.userId, lessonProgress.lessonId] });
    return;
  }

  await db
    .delete(lessonProgress)
    .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, lessonId)));
}

export async function listCompletionDates(userId: string, limit: number): Promise<string[]> {
  const rows = await getDb()
    .select({ completedAt: lessonProgress.completedAt })
    .from(lessonProgress)
    .where(eq(lessonProgress.userId, userId))
    .orderBy(desc(lessonProgress.completedAt))
    .limit(limit);

  return rows.map((row) => row.completedAt.toISOString().slice(0, 10));
}
