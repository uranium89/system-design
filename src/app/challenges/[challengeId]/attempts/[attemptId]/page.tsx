import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CheckList } from "@/components/feedback/check-list";
import { RetryPanel } from "@/components/feedback/retry-panel";
import { ScoreSummary } from "@/components/feedback/score-summary";
import { ShareDialog } from "@/components/feedback/share-dialog";
import { getAttemptById } from "@/db/repositories/attempts";
import { getScoreForAttempt } from "@/db/repositories/scores";
import { findShareForAttempt } from "@/db/repositories/shares";
import { loadCurriculum } from "@/domain/content/load";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Attempt report",
  description: "A score with a written reason for every rubric check.",
};

export default async function AttemptReportPage({
  params,
}: {
  params: Promise<{ challengeId: string; attemptId: string }>;
}) {
  const { challengeId, attemptId } = await params;
  const user = await requireUser(`/challenges/${challengeId}/attempts/${attemptId}`);

  const attempt = await getAttemptById(attemptId);
  if (!attempt || attempt.userId !== user.id || attempt.challengeId !== challengeId) notFound();

  const score = await getScoreForAttempt(attemptId);
  if (!score) notFound();

  const curriculum = await loadCurriculum();
  const challenge = curriculum.challengeById.get(challengeId);
  if (!challenge) notFound();

  const share = await findShareForAttempt(attemptId);
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const proto = headerList.get("x-forwarded-proto") ?? "http";
  const origin = process.env.APP_URL ?? `${proto}://${host}`;
  const initialUrl = share && !share.revokedAt ? `${origin}/s/${share.token}` : null;

  return (
    <div className="flex flex-col gap-section">
      <nav aria-label="Breadcrumb" className="text-caption text-muted-foreground">
        <Link href="/challenges" className="rounded-small underline">
          Challenges
        </Link>{" "}
        /{" "}
        <Link href={`/challenges/${challengeId}`} className="rounded-small underline">
          {challenge.title}
        </Link>{" "}
        / <span aria-current="page">Attempt report</span>
      </nav>

      <header className="flex flex-col gap-2">
        <h1 className="text-display font-semibold tracking-tight">{challenge.title}</h1>
        <p className="text-body text-muted-foreground">
          Rubric version {score.rubricVersion} · submitted{" "}
          {new Date(score.createdAt).toLocaleString()}
        </p>
      </header>

      <ScoreSummary total={score.total} maxTotal={score.maxTotal} />
      <CheckList checks={score.checks} />
      <ShareDialog attemptId={attemptId} initialUrl={initialUrl} />

      <section aria-labelledby="retry-heading" className="flex flex-col gap-2">
        <h2 id="retry-heading" className="text-heading font-semibold">
          Keep going
        </h2>
        <p className="text-body text-muted-foreground">
          A retry starts a new attempt with an empty canvas. This report stays as it is.
        </p>
        <RetryPanel attemptId={attemptId} challengeId={challengeId} />
      </section>
    </div>
  );
}
