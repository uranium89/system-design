import Link from "next/link";

const nav = [
  { href: "/learn", label: "Learn" },
  { href: "/challenges", label: "Challenges" },
  { href: "/dashboard", label: "Dashboard" },
];

export function AppHeader() {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-gutter px-gutter py-3">
        <Link href="/" className="rounded-small font-semibold tracking-tight">
          System Design Lab
        </Link>
        <nav aria-label="Main" className="flex items-center gap-gutter text-body">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-small text-muted-foreground hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
