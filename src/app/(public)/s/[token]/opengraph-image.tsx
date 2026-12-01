import { ImageResponse } from "next/og";

import { getAttemptById } from "@/db/repositories/attempts";
import { getScoreForAttempt } from "@/db/repositories/scores";
import { findActiveShare } from "@/db/repositories/shares";
import { loadCurriculum } from "@/domain/content/load";
import { scoreBand } from "@/domain/scoring/band";
import { isValidShareToken } from "@/domain/share/token";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A shared system design and its score";

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const fallback = new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          background: "rgb(250, 251, 253)",
          color: "rgb(32, 38, 51)",
          fontSize: 48,
        }}
      >
        System Design Lab
      </div>
    ),
    size,
  );

  if (!isValidShareToken(token)) return fallback;

  const share = await findActiveShare(token);
  if (!share) return fallback;

  const attempt = await getAttemptById(share.attemptId);
  if (!attempt) return fallback;

  const score = await getScoreForAttempt(attempt.id);
  if (!score) return fallback;

  const curriculum = await loadCurriculum();
  const challenge = curriculum.challengeById.get(attempt.challengeId);
  if (!challenge) return fallback;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: 64,
          background: "rgb(250, 251, 253)",
          color: "rgb(32, 38, 51)",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, color: "rgb(110, 118, 135)" }}>
          System Design Lab · shared design
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", fontSize: 64, fontWeight: 700 }}>{challenge.title}</div>
          <div style={{ display: "flex", fontSize: 44 }}>
            {score.total} / 100 · {scoreBand(score.total)}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "rgb(110, 118, 135)" }}>
          Every point traces to a named rubric check.
        </div>
      </div>
    ),
    size,
  );
}
