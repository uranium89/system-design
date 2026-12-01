"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createDraftAttempt, findDraftAttempt } from "@/db/repositories/attempts";
import { loadCurriculum } from "@/domain/content/load";
import { getCurrentUser } from "@/lib/auth/session";

const inputSchema = z.object({ challengeId: z.string().min(1) });

export async function startAttempt(input: {
  challengeId: string;
}): Promise<{ ok: true; attemptId: string } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthenticated" };

  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const curriculum = await loadCurriculum();
  const challenge = curriculum.challengeById.get(parsed.data.challengeId);
  if (!challenge) return { ok: false, error: "not_found" };

  const existing = await findDraftAttempt(user.id, challenge.id);
  if (existing) return { ok: true, attemptId: existing.id };

  const attempt = await createDraftAttempt({
    userId: user.id,
    challengeId: challenge.id,
    rubricVersion: challenge.rubric.version,
  });

  revalidatePath("/challenges");
  revalidatePath(`/challenges/${challenge.id}`);

  return { ok: true, attemptId: attempt.id };
}
