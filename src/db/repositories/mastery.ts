import { desc, eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { attemptScores, attempts } from "@/db/schema";

export interface ScoredAttemptRow {
  attemptId: string;
  challengeId: string;
  total: number;
  createdAt: string;
}

/** One query: every scored attempt for a user, newest first. */
export async function listScoredAttemptsForUser(userId: string): Promise<ScoredAttemptRow[]> {
  const rows = await getDb()
    .select({
      attemptId: attemptScores.attemptId,
      challengeId: attempts.challengeId,
      total: attemptScores.total,
      createdAt: attemptScores.createdAt,
    })
    .from(attemptScores)
    .innerJoin(attempts, eq(attemptScores.attemptId, attempts.id))
    .where(eq(attempts.userId, userId))
    .orderBy(desc(attemptScores.createdAt));

  return rows.map((row) => ({
    attemptId: row.attemptId,
    challengeId: row.challengeId,
    total: row.total,
    createdAt: row.createdAt.toISOString(),
  }));
}
