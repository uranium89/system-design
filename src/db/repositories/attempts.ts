import { and, desc, eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { attempts } from "@/db/schema";

export type AttemptStatus = "draft" | "submitted" | "scored";

export interface AttemptRow {
  id: string;
  userId: string;
  challengeId: string;
  rubricVersion: string;
  status: AttemptStatus;
  graph: unknown;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
}

function toRow(row: typeof attempts.$inferSelect): AttemptRow {
  return {
    id: row.id,
    userId: row.userId,
    challengeId: row.challengeId,
    rubricVersion: row.rubricVersion,
    status: row.status as AttemptStatus,
    graph: row.graph,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
  };
}

export async function findDraftAttempt(
  userId: string,
  challengeId: string,
): Promise<AttemptRow | null> {
  const [row] = await getDb()
    .select()
    .from(attempts)
    .where(
      and(
        eq(attempts.userId, userId),
        eq(attempts.challengeId, challengeId),
        eq(attempts.status, "draft"),
      ),
    )
    .limit(1);

  return row ? toRow(row) : null;
}

/**
 * Creates the single open draft for a user and challenge. The partial unique
 * index is the source of truth, so a concurrent insert loses quietly and the
 * existing draft is returned.
 */
export async function createDraftAttempt(input: {
  userId: string;
  challengeId: string;
  rubricVersion: string;
}): Promise<AttemptRow> {
  const [row] = await getDb()
    .insert(attempts)
    .values({
      userId: input.userId,
      challengeId: input.challengeId,
      rubricVersion: input.rubricVersion,
    })
    .onConflictDoNothing()
    .returning();

  if (row) return toRow(row);

  const existing = await findDraftAttempt(input.userId, input.challengeId);
  if (!existing) throw new Error("Could not create or find a draft attempt.");
  return existing;
}

export async function listAttemptsForUser(userId: string): Promise<AttemptRow[]> {
  const rows = await getDb()
    .select()
    .from(attempts)
    .where(eq(attempts.userId, userId))
    .orderBy(desc(attempts.createdAt));

  return rows.map(toRow);
}

export async function getAttemptById(attemptId: string): Promise<AttemptRow | null> {
  const [row] = await getDb().select().from(attempts).where(eq(attempts.id, attemptId)).limit(1);
  return row ? toRow(row) : null;
}

export async function saveDraftGraph(
  attemptId: string,
  userId: string,
  graph: unknown,
): Promise<string | null> {
  const [row] = await getDb()
    .update(attempts)
    .set({ graph, updatedAt: new Date() })
    .where(
      and(eq(attempts.id, attemptId), eq(attempts.userId, userId), eq(attempts.status, "draft")),
    )
    .returning({ updatedAt: attempts.updatedAt });

  return row ? row.updatedAt.toISOString() : null;
}

export async function findLatestAttempt(
  userId: string,
  challengeId: string,
): Promise<AttemptRow | null> {
  const [row] = await getDb()
    .select()
    .from(attempts)
    .where(and(eq(attempts.userId, userId), eq(attempts.challengeId, challengeId)))
    .orderBy(desc(attempts.createdAt))
    .limit(1);

  return row ? toRow(row) : null;
}
