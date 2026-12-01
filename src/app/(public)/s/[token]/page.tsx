import "@xyflow/react/dist/style.css";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ReadOnlyCanvas } from "@/components/canvas/read-only-canvas";
import { CheckList } from "@/components/feedback/check-list";
import { ScoreSummary } from "@/components/feedback/score-summary";
import { getAttemptById } from "@/db/repositories/attempts";
import { getScoreForAttempt } from "@/db/repositories/scores";
import { findActiveShare } from "@/db/repositories/shares";
import { loadCurriculum } from "@/domain/content/load";
import { parseDesignGraph } from "@/domain/graph/schema";
import { EMPTY_GRAPH, type DesignGraph } from "@/domain/graph/types";
import { isValidShareToken } from "@/domain/share/token";

export const metadata: Metadata = {
  title: "Shared design",
  description: "A read-only system design with its score and every rubric check.",
  robots: { index: false, follow: false },
};

function storedGraph(value: unknown): DesignGraph {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return parseDesignGraph(value);
  }
  if (Object.keys(value as Record<string, unknown>).length === 0) return EMPTY_GRAPH;
  return parseDesignGraph(value);
}

export default async function SharedDesignPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isValidShareToken(token)) notFound();

  const share = await findActiveShare(token);
  if (!share) notFound();

  const attempt = await getAttemptById(share.attemptId);
  if (!attempt) notFound();

  const score = await getScoreForAttempt(attempt.id);
  if (!score) notFound();

  const curriculum = await loadCurriculum();
  const challenge = curriculum.challengeById.get(attempt.challengeId);
  if (!challenge) notFound();

  let graph: DesignGraph;
  try {
    graph = storedGraph(attempt.graph);
  } catch {
    notFound();
  }

  return (
    <div className="flex flex-col gap-section">
      <header className="flex flex-col gap-2">
        <p className="text-caption font-medium uppercase tracking-wide text-muted-foreground">
          Shared design
        </p>
        <h1 className="text-display font-semibold tracking-tight">{challenge.title}</h1>
        <p className="text-body text-muted-foreground">
          A read-only view. No account is needed to review it.
        </p>
      </header>

      <ScoreSummary total={score.total} maxTotal={score.maxTotal} />
      <ReadOnlyCanvas graph={graph} />
      <CheckList checks={score.checks} />

      <p className="text-caption text-muted-foreground">
        Shared from{" "}
        <Link href="/" className="rounded-small underline">
          System Design Lab
        </Link>
        .
      </p>
    </div>
  );
}
