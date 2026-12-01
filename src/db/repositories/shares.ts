import { and, eq, isNull } from "drizzle-orm";

import { getDb } from "@/db/client";
import { designShares } from "@/db/schema";
import { newShareToken } from "@/domain/share/token";

export interface ShareRow {
  id: string;
  attemptId: string;
  token: string;
  createdAt: string;
  revokedAt: string | null;
}

function toRow(row: typeof designShares.$inferSelect): ShareRow {
  return {
    id: row.id,
    attemptId: row.attemptId,
    token: row.token,
    createdAt: row.createdAt.toISOString(),
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
  };
}

/** Idempotent per attempt; re-sharing a revoked attempt reactivates its link. */
export async function createShare(attemptId: string): Promise<ShareRow> {
  const db = getDb();
  const [inserted] = await db
    .insert(designShares)
    .values({ attemptId, token: newShareToken() })
    .onConflictDoNothing()
    .returning();

  if (inserted) return toRow(inserted);

  const [existing] = await db
    .select()
    .from(designShares)
    .where(eq(designShares.attemptId, attemptId))
    .limit(1);
  if (!existing) throw new Error("Could not create or find a share for this attempt.");

  if (existing.revokedAt) {
    const [reactivated] = await db
      .update(designShares)
      .set({ revokedAt: null })
      .where(eq(designShares.id, existing.id))
      .returning();
    if (reactivated) return toRow(reactivated);
  }

  return toRow(existing);
}

export async function findActiveShare(token: string): Promise<ShareRow | null> {
  const [row] = await getDb()
    .select()
    .from(designShares)
    .where(and(eq(designShares.token, token), isNull(designShares.revokedAt)))
    .limit(1);

  return row ? toRow(row) : null;
}

export async function findShareForAttempt(attemptId: string): Promise<ShareRow | null> {
  const [row] = await getDb()
    .select()
    .from(designShares)
    .where(eq(designShares.attemptId, attemptId))
    .limit(1);

  return row ? toRow(row) : null;
}

/** Keeps the row so the token can never be reused by another attempt. */
export async function revokeShare(attemptId: string): Promise<void> {
  await getDb()
    .update(designShares)
    .set({ revokedAt: new Date() })
    .where(and(eq(designShares.attemptId, attemptId), isNull(designShares.revokedAt)));
}
