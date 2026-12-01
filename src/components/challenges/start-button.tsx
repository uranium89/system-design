"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { startAttempt } from "@/app/challenges/actions";
import { Button } from "@/components/ui/button";

export function StartButton({ challengeId }: { challengeId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onClick() {
    setError(null);
    startTransition(async () => {
      const result = await startAttempt({ challengeId });
      if (result.ok) {
        router.refresh();
        return;
      }
      if (result.error === "unauthenticated") {
        router.push(`/signin?callbackUrl=${encodeURIComponent(`/challenges/${challengeId}`)}`);
        return;
      }
      setError("Could not start this challenge. Try again.");
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <Button type="button" onClick={onClick} disabled={pending}>
        {pending ? "Starting…" : "Start"}
      </Button>
      {error ? (
        <p role="alert" className="text-caption text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
