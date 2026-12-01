import Link from "next/link";

export function AppHeader() {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-gutter px-gutter py-3">
        <Link href="/" className="rounded-small font-semibold tracking-tight">
          System Design Lab
        </Link>
      </div>
    </header>
  );
}
