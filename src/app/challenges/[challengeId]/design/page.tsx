import "@xyflow/react/dist/style.css";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getAttemptForEditing } from "@/app/challenges/actions";
import { CanvasShell } from "@/components/canvas/canvas-shell";
import { buttonVariants } from "@/components/ui/button";
import {
  createDraftAttempt,
  findDraftAttempt,
  findLatestAttempt,
} from "@/db/repositories/attempts";
import { loadCurriculum } from "@/domain/content/load";
import { requireUser } from "@/lib/auth/session";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ challengeId: string }>;
}): Promise<Metadata> {
  const { challengeId } = await params;
  const curriculum = await loadCurriculum();
  const challenge = curriculum.challengeById.get(challengeId);
  return { title: challenge ? `Design: ${challenge.title}` : "Design canvas" };
}

export default async function DesignPage({
  params,
}: {
  params: Promise<{ challengeId: string }>;
}) {
  const { challengeId } = await params;
  const user = await requireUser(`/challenges/${challengeId}/design`);
  const curriculum = await loadCurriculum();
  const challenge = curriculum.challengeById.get(challengeId);
  if (!challenge) notFound();

  let attempt = await findDraftAttempt(user.id, challenge.id);

  if (!attempt) {
    const latest = await findLatestAttempt(user.id, challenge.id);
    if (latest && latest.status !== "draft") {
      return (
        <div className="flex flex-col gap-4">
          <h1 className="text-display font-semibold tracking-tight">{challenge.title}</h1>
          <p className="text-body text-muted-foreground">
            This attempt has been submitted and is read-only.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/challenges/${challenge.id}/attempts/${latest.id}`}
              prefetch={false}
              className={buttonVariants({ size: "md" })}
            >
              View report
            </Link>
          </div>
        </div>
      );
    }

    attempt =
      latest ??
      (await createDraftAttempt({
        userId: user.id,
        challengeId: challenge.id,
        rubricVersion: challenge.rubric.version,
      }));
  }

  const editing = await getAttemptForEditing({ attemptId: attempt.id });
  if (!editing.ok) notFound();

  if (editing.attempt.status !== "draft") {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-display font-semibold tracking-tight">{challenge.title}</h1>
        <p className="text-body text-muted-foreground">
          This attempt has been submitted and is read-only.
        </p>
        <div>
          <Link
            href={`/challenges/${challenge.id}/attempts/${editing.attempt.id}`}
            prefetch={false}
            className={buttonVariants({ size: "md" })}
          >
            View report
          </Link>
        </div>
      </div>
    );
  }

  return (
    <CanvasShell
      attemptId={editing.attempt.id}
      challengeId={challenge.id}
      initialGraph={editing.attempt.graph}
      challengeTitle={challenge.title}
    />
  );
}
