"use client";

import { useState, useTransition } from "react";

import { createShareLink, revokeShareLink } from "@/app/challenges/actions";
import { Button } from "@/components/ui/button";

export function ShareDialog({
  attemptId,
  initialUrl,
}: {
  attemptId: string;
  initialUrl: string | null;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function create() {
    setError(null);
    startTransition(async () => {
      const result = await createShareLink({ attemptId });
      if (result.ok) setUrl(result.url);
      else setError("Could not create a share link. Try again.");
    });
  }

  function revoke() {
    setError(null);
    startTransition(async () => {
      const result = await revokeShareLink({ attemptId });
      if (result.ok) setUrl(null);
      else setError("Could not revoke the link. Try again.");
    });
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section aria-labelledby="share-heading" className="flex flex-col gap-2">
      <h2 id="share-heading" className="text-heading font-semibold">
        Share
      </h2>
      <p className="text-body text-muted-foreground">
        {url
          ? "Shared. Anyone with the link can read this design; nobody can edit it."
          : "Not shared. A link shows this design, its score and its checks without an account."}
      </p>

      {url ? (
        <div className="flex flex-wrap items-center gap-2">
          <input
            readOnly
            value={url}
            aria-label="Share link"
            className="h-10 min-w-0 flex-1 rounded-base border border-border bg-surface px-3 font-mono text-caption"
          />
          <Button type="button" variant="secondary" onClick={() => void copy()}>
            {copied ? "Copied" : "Copy link"}
          </Button>
          <Button type="button" variant="ghost" onClick={revoke} disabled={pending}>
            Revoke link
          </Button>
        </div>
      ) : (
        <div>
          <Button type="button" onClick={create} disabled={pending}>
            {pending ? "Creating…" : "Share design"}
          </Button>
        </div>
      )}

      {error ? (
        <p role="alert" className="text-caption text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
