"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { submitAttempt } from "@/app/challenges/actions";
import { Button } from "@/components/ui/button";

export function SubmitButton({
  attemptId,
  challengeId,
  disabled,
}: {
  attemptId: string;
  challengeId: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await submitAttempt({ attemptId });

      if (result.ok || result.error === "conflict") {
        router.push(`/challenges/${challengeId}/attempts/${attemptId}`);
        return;
      }
      if (result.error === "empty_design") {
        setConfirming(false);
        setError("Add at least one node before submitting.");
        return;
      }
      if (result.error === "invalid") {
        setConfirming(false);
        setError("This rubric version is no longer available. Start a new attempt.");
        return;
      }
      setConfirming(false);
      setError("Could not submit. Try again.");
    });
  }

  if (confirming) {
    return (
      <div
        role="group"
        aria-label="Confirm submit"
        className="flex flex-col gap-2 rounded-base border border-border bg-surface p-3"
      >
        <p className="text-caption">You can&apos;t edit this attempt after submitting.</p>
        <div className="flex gap-2">
          <Button type="button" onClick={submit} disabled={pending}>
            {pending ? "Submitting…" : "Confirm submit"}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>
            Cancel
          </Button>
        </div>
        {error ? (
          <p role="alert" className="text-caption text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <Button type="button" onClick={() => setConfirming(true)} disabled={disabled}>
        Submit design
      </Button>
      {error ? (
        <p role="alert" className="text-caption text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
