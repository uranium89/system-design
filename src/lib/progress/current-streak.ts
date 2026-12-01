import { listCompletionDates } from "@/db/repositories/progress";
import { computeStreak, type StreakResult } from "@/domain/progress/streak";

export async function getCurrentStreak(userId: string): Promise<StreakResult> {
  const dates = await listCompletionDates(userId, 400);
  const today = new Date().toISOString().slice(0, 10);
  return computeStreak(dates, today);
}
