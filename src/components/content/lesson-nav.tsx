import Link from "next/link";

interface Neighbour {
  href: string;
  title: string;
}

export function LessonNav({ previous, next }: { previous?: Neighbour; next?: Neighbour }) {
  return (
    <nav aria-label="Lesson navigation" className="mt-10 flex flex-wrap justify-between gap-4 border-t border-border pt-4">
      {previous ? (
        <Link href={previous.href} className="max-w-[45%] rounded-small text-body underline">
          ← {previous.title}
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={next.href} className="max-w-[45%] text-right rounded-small text-body underline">
          {next.title} →
        </Link>
      ) : null}
    </nav>
  );
}
