"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { startRetry } from "@/app/challenges/actions";
import { Button } from "@/components/ui/button";

export function RetryPanel({
  attemptId,
  challengeId,
}: {
  attemptId: string;
  challengeId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function retry() {
    setError(null);
    startTransition(async () => {
      const result = await startRetry({ attemptId });
      if (result.ok) {
        router.push(`/challenges/${challengeId}/design`);
        return;
      }
      setError("Could not start a retry. Try again.");
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <Button type="button" onClick={retry} disabled={pending}>
        {pending ? "Starting…" : "Try again"}
      </Button>
      {error ? (
        <p role="alert" className="text-caption text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
