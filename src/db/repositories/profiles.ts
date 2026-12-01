import { eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { profiles } from "@/db/schema";
import {
  defaultDisplayName,
  type ProfileInput,
  type TargetRole,
} from "@/lib/auth/profile-schema";

export interface ProfileRow {
  displayName: string;
  targetRole: TargetRole;
  weeklyGoalMinutes: number;
}

function toProfileRow(row: typeof profiles.$inferSelect): ProfileRow {
  return {
    displayName: row.displayName,
    targetRole: row.targetRole as TargetRole,
    weeklyGoalMinutes: row.weeklyGoalMinutes,
  };
}

export async function getProfile(userId: string): Promise<ProfileRow | null> {
  const [row] = await getDb()
    .select()
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  return row ? toProfileRow(row) : null;
}

/** Creates the profile once; later calls return the existing row. */
export async function ensureProfile(
  userId: string,
  name?: string | null,
  email?: string | null,
): Promise<ProfileRow> {
  const existing = await getProfile(userId);
  if (existing) return existing;

  const [inserted] = await getDb()
    .insert(profiles)
    .values({ userId, displayName: defaultDisplayName(name, email) })
    .onConflictDoNothing({ target: profiles.userId })
    .returning();

  if (inserted) return toProfileRow(inserted);

  const raced = await getProfile(userId);
  if (!raced) throw new Error("Could not create a profile for this user.");
  return raced;
}

export async function updateProfile(userId: string, input: ProfileInput): Promise<void> {
  await getDb()
    .update(profiles)
    .set({
      displayName: input.displayName,
      targetRole: input.targetRole,
      weeklyGoalMinutes: input.weeklyGoalMinutes,
      updatedAt: new Date(),
    })
    .where(eq(profiles.userId, userId));
}
