"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  createDraftAttempt,
  findDraftAttempt,
  getAttemptById,
  saveDraftGraph,
} from "@/db/repositories/attempts";
import { loadCurriculum } from "@/domain/content/load";
import { parseDesignGraph } from "@/domain/graph/schema";
import { EMPTY_GRAPH, type DesignGraph } from "@/domain/graph/types";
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

export type EditingError = "unauthenticated" | "not_found" | "forbidden" | "invalid";

function normalizeStoredGraph(value: unknown): DesignGraph {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return parseDesignGraph(value);
  }
  if (Object.keys(value as Record<string, unknown>).length === 0) return EMPTY_GRAPH;
  return parseDesignGraph(value);
}

export async function getAttemptForEditing(input: {
  attemptId: string;
}): Promise<
  | { ok: true; attempt: { id: string; challengeId: string; graph: DesignGraph; status: string } }
  | { ok: false; error: EditingError }
> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthenticated" };

  const attempt = await getAttemptById(input.attemptId);
  if (!attempt || attempt.userId !== user.id) return { ok: false, error: "forbidden" };

  try {
    return {
      ok: true,
      attempt: {
        id: attempt.id,
        challengeId: attempt.challengeId,
        graph: normalizeStoredGraph(attempt.graph),
        status: attempt.status,
      },
    };
  } catch {
    return { ok: false, error: "invalid" };
  }
}

export async function saveGraph(input: {
  attemptId: string;
  graph: unknown;
}): Promise<
  | { ok: true; savedAt: string }
  | { ok: false; error: "unauthenticated" | "forbidden" | "invalid" | "conflict" }
> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthenticated" };

  const attempt = await getAttemptById(input.attemptId);
  if (!attempt || attempt.userId !== user.id) return { ok: false, error: "forbidden" };
  if (attempt.status !== "draft") return { ok: false, error: "conflict" };

  let graph: DesignGraph;
  try {
    graph = parseDesignGraph(input.graph);
  } catch {
    return { ok: false, error: "invalid" };
  }

  const savedAt = await saveDraftGraph(attempt.id, user.id, graph);
  if (!savedAt) return { ok: false, error: "conflict" };

  revalidatePath(`/challenges/${attempt.challengeId}`);
  return { ok: true, savedAt };
}
