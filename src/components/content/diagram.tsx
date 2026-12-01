import type { ReactNode } from "react";

export function Diagram({ caption, children }: { caption?: string; children?: ReactNode }) {
  return (
    <figure className="my-4">
      {children}
      {caption ? (
        <figcaption className="mt-1 text-caption text-muted-foreground">{caption}</figcaption>
      ) : null}
    </figure>
  );
}
