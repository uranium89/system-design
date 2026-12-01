"use client";

import { useState, useTransition } from "react";

import { toggleLessonComplete } from "@/app/learn/actions";
import { Button } from "@/components/ui/button";

export function CompleteButton({
  lessonId,
  initialCompleted,
}: {
  lessonId: string;
  initialCompleted: boolean;
}) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !completed;
    setCompleted(next);
    setError(null);

    startTransition(async () => {
      const result = await toggleLessonComplete({ lessonId, completed: next });
      if (!result.ok) {
        setCompleted(!next);
        setError(
          result.error === "unauthenticated"
            ? "Sign in to track progress."
            : "Could not save. Try again.",
        );
      }
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <Button
        type="button"
        variant={completed ? "secondary" : "primary"}
        aria-pressed={completed}
        disabled={pending}
        onClick={toggle}
      >
        {completed ? "Completed" : "Mark as complete"}
      </Button>
      {error ? (
        <p role="alert" className="text-caption text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
