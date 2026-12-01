import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";

import { RubricPreview } from "@/components/challenges/rubric-preview";
import { StartButton } from "@/components/challenges/start-button";
import { TargetList } from "@/components/challenges/target-list";
import { mdxComponents } from "@/components/content/mdx";
import { Prose } from "@/components/content/prose";
import { buttonVariants } from "@/components/ui/button";
import { findDraftAttempt } from "@/db/repositories/attempts";
import { listScoresForChallenge } from "@/db/repositories/scores";
import { loadCurriculum } from "@/domain/content/load";
import { getCurrentUser } from "@/lib/auth/session";
import { remarkHeadingIds } from "@/lib/content/remark-heading-ids";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ challengeId: string }>;
}): Promise<Metadata> {
  const { challengeId } = await params;
  const curriculum = await loadCurriculum();
  const challenge = curriculum.challengeById.get(challengeId);
  if (!challenge) return { title: "Challenge not found" };
  return { title: challenge.title, description: challenge.requirements[0] };
}

export default async function ChallengeBriefPage({
  params,
}: {
  params: Promise<{ challengeId: string }>;
}) {
  const { challengeId } = await params;
  const [curriculum, user] = await Promise.all([loadCurriculum(), getCurrentUser()]);
  const challenge = curriculum.challengeById.get(challengeId);
  if (!challenge) notFound();

  const total = challenge.rubric.checks.reduce((sum, check) => sum + check.points, 0);
  if (total !== 100) throw new Error(`Challenge ${challenge.id} has an invalid rubric total.`);

  const draft = user ? await findDraftAttempt(user.id, challenge.id) : null;
  const history = user ? await listScoresForChallenge(user.id, challenge.id) : [];

  return (
    <div className="flex flex-col gap-section">
      <nav aria-label="Breadcrumb" className="text-caption text-muted-foreground">
        <Link href="/challenges" className="rounded-small underline">
          Challenges
        </Link>{" "}
        / <span aria-current="page">{challenge.title}</span>
      </nav>

      <header className="flex flex-col gap-3">
        <h1 className="text-display font-semibold tracking-tight">{challenge.title}</h1>
        <p className="text-caption text-muted-foreground">
          {challenge.difficulty} · {challenge.estimatedMinutes} min
        </p>
        <ul className="flex flex-wrap gap-2" aria-label="Competencies">
          {challenge.competencies.map((competency) => (
            <li key={competency} className="rounded-small border border-border px-2 py-0.5 text-caption">
              {competency}
            </li>
          ))}
        </ul>
        <div>
          {!user ? (
            <Link
              href={`/signin?callbackUrl=${encodeURIComponent(`/challenges/${challenge.id}`)}`}
              className={buttonVariants({ size: "md" })}
            >
              Start
            </Link>
          ) : draft ? (
            <Link
              href={`/challenges/${challenge.id}/design`}
              prefetch={false}
              className={buttonVariants({ size: "md" })}
            >
              Continue
            </Link>
          ) : (
            <StartButton challengeId={challenge.id} />
          )}
        </div>
      </header>

      <section aria-labelledby="brief-heading" className="flex flex-col gap-3">
        <h2 id="brief-heading" className="text-heading font-semibold">
          Brief
        </h2>
        <Prose>
          <MDXRemote
            source={challenge.brief}
            components={mdxComponents}
            options={{ mdxOptions: { remarkPlugins: [remarkHeadingIds] } }}
          />
        </Prose>
      </section>

      <section aria-labelledby="requirements-heading" className="flex flex-col gap-2">
        <h2 id="requirements-heading" className="text-heading font-semibold">
          Requirements
        </h2>
        <ul className="list-disc space-y-1 pl-5">
          {challenge.requirements.map((requirement) => (
            <li key={requirement}>{requirement}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="targets-heading" className="flex flex-col gap-2">
        <h2 id="targets-heading" className="text-heading font-semibold">
          Targets
        </h2>
        <TargetList targets={challenge.targets} />
      </section>

      <section aria-labelledby="constraints-heading" className="flex flex-col gap-2">
        <h2 id="constraints-heading" className="text-heading font-semibold">
          Constraints
        </h2>
        <ul className="list-disc space-y-1 pl-5">
          {challenge.constraints.map((constraint) => (
            <li key={constraint}>{constraint}</li>
          ))}
        </ul>
      </section>

      <RubricPreview rubric={challenge.rubric} />

      {history.length > 0 ? (
        <section aria-labelledby="history-heading" className="flex flex-col gap-2">
          <h2 id="history-heading" className="text-heading font-semibold">
            Your attempts
          </h2>
          <ol className="flex flex-col gap-2">
            {history.map((entry) => (
              <li key={entry.attemptId}>
                <Link
                  href={`/challenges/${challenge.id}/attempts/${entry.attemptId}`}
                  className="flex items-baseline justify-between gap-4 rounded-base border border-border bg-surface px-4 py-2 hover:bg-muted"
                >
                  <span className="font-medium">
                    {entry.total} / {entry.maxTotal}
                  </span>
                  <span className="text-caption text-muted-foreground">
                    {new Date(entry.createdAt).toLocaleString()}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
