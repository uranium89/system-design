import { and, desc, eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { attemptScores, attempts } from "@/db/schema";
import type { CheckResult } from "@/domain/scoring/types";

export interface StoredScore {
  attemptId: string;
  total: number;
  maxTotal: number;
  rubricVersion: string;
  checks: CheckResult[];
  createdAt: string;
}

export interface ScoreSummaryRow {
  attemptId: string;
  total: number;
  maxTotal: number;
  rubricVersion: string;
  createdAt: string;
  submittedAt: string | null;
}

function toStoredScore(row: typeof attemptScores.$inferSelect): StoredScore {
  return {
    attemptId: row.attemptId,
    total: row.total,
    maxTotal: row.maxTotal,
    rubricVersion: row.rubricVersion,
    checks: row.checks,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Idempotent on attempt_id: a second insert returns the stored row. */
export async function insertScore(
  input: Omit<StoredScore, "createdAt">,
): Promise<StoredScore> {
  const [row] = await getDb()
    .insert(attemptScores)
    .values({
      attemptId: input.attemptId,
      total: input.total,
      maxTotal: input.maxTotal,
      rubricVersion: input.rubricVersion,
      checks: input.checks,
    })
    .onConflictDoNothing()
    .returning();

  if (row) return toStoredScore(row);

  const existing = await getScoreForAttempt(input.attemptId);
  if (!existing) throw new Error("Could not insert or find a score for this attempt.");
  return existing;
}

export async function getScoreForAttempt(attemptId: string): Promise<StoredScore | null> {
  const [row] = await getDb()
    .select()
    .from(attemptScores)
    .where(eq(attemptScores.attemptId, attemptId))
    .limit(1);

  return row ? toStoredScore(row) : null;
}

export async function listScoresForUser(
  userId: string,
  limit: number,
): Promise<ScoreSummaryRow[]> {
  const rows = await getDb()
    .select({
      attemptId: attemptScores.attemptId,
      total: attemptScores.total,
      maxTotal: attemptScores.maxTotal,
      rubricVersion: attemptScores.rubricVersion,
      createdAt: attemptScores.createdAt,
      submittedAt: attempts.submittedAt,
    })
    .from(attemptScores)
    .innerJoin(attempts, eq(attemptScores.attemptId, attempts.id))
    .where(eq(attempts.userId, userId))
    .orderBy(desc(attemptScores.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    attemptId: row.attemptId,
    total: row.total,
    maxTotal: row.maxTotal,
    rubricVersion: row.rubricVersion,
    createdAt: row.createdAt.toISOString(),
    submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
  }));
}

export async function listScoresForChallenge(
  userId: string,
  challengeId: string,
): Promise<ScoreSummaryRow[]> {
  const rows = await getDb()
    .select({
      attemptId: attemptScores.attemptId,
      total: attemptScores.total,
      maxTotal: attemptScores.maxTotal,
      rubricVersion: attemptScores.rubricVersion,
      createdAt: attemptScores.createdAt,
      submittedAt: attempts.submittedAt,
    })
    .from(attemptScores)
    .innerJoin(attempts, eq(attemptScores.attemptId, attempts.id))
    .where(and(eq(attempts.userId, userId), eq(attempts.challengeId, challengeId)))
    .orderBy(desc(attemptScores.createdAt));

  return rows.map((row) => ({
    attemptId: row.attemptId,
    total: row.total,
    maxTotal: row.maxTotal,
    rubricVersion: row.rubricVersion,
    createdAt: row.createdAt.toISOString(),
    submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
  }));
}

/**
 * One transaction: flip the attempt to scored only if it is still a draft,
 * then append the score. Concurrent submissions therefore produce one row.
 */
export async function finalizeAttemptScore(
  input: Omit<StoredScore, "createdAt">,
): Promise<boolean> {
  return getDb().transaction(async (tx) => {
    const [updated] = await tx
      .update(attempts)
      .set({ status: "scored", submittedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(attempts.id, input.attemptId), eq(attempts.status, "draft")))
      .returning({ id: attempts.id });

    if (!updated) return false;

    await tx
      .insert(attemptScores)
      .values({
        attemptId: input.attemptId,
        total: input.total,
        maxTotal: input.maxTotal,
        rubricVersion: input.rubricVersion,
        checks: input.checks,
      })
      .onConflictDoNothing();

    return true;
  });
}
