import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";

const loop = [
  { step: "Learn", detail: "Read a short, ordered lesson." },
  { step: "Draw", detail: "Build the architecture on a real canvas." },
  { step: "Score", detail: "Every point traces to a named check." },
  { step: "Improve", detail: "Retry and watch mastery move." },
];

export default function HomePage() {
  return (
    <div className="flex flex-col gap-section">
      <section className="flex flex-col gap-4">
        <p className="text-caption font-medium uppercase tracking-wide text-muted-foreground">
          A practice gym for system design
        </p>
        <h1 className="max-w-2xl text-display font-semibold tracking-tight">
          Design systems. Get scored on the decisions you actually made.
        </h1>
        <p className="max-w-2xl text-heading text-muted-foreground">
          Short lessons, real challenges, and deterministic feedback that names the missing
          cache, queue, or replica — no black-box grade.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/learn" prefetch={false} className={buttonVariants({ size: "md" })}>
            Start learning
          </Link>
          <Link href="/challenges" prefetch={false} className={buttonVariants({ variant: "secondary", size: "md" })}>
            Open a challenge
          </Link>
        </div>
      </section>

      <section aria-labelledby="loop-heading" className="flex flex-col gap-4">
        <h2 id="loop-heading" className="text-heading font-semibold">
          The loop
        </h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {loop.map((item, index) => (
            <li key={item.step}>
              <Card className="h-full">
                <CardTitle>
                  <span className="mr-2 text-muted-foreground">{index + 1}.</span>
                  {item.step}
                </CardTitle>
                <CardDescription>{item.detail}</CardDescription>
              </Card>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
