import Link from "next/link";

import { signOutAction } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { StreakBadge } from "@/components/progress/streak-badge";
import { getCurrentUser } from "@/lib/auth/session";
import { getCurrentStreak } from "@/lib/progress/current-streak";

function initials(displayName: string): string {
  return displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export async function AppHeader() {
  const user = await getCurrentUser();
  const streak = user ? await getCurrentStreak(user.id) : null;

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-gutter px-gutter py-3">
        <Link href="/" className="rounded-small font-semibold tracking-tight">
          System Design Lab
        </Link>

        {user ? (
          <div className="flex items-center gap-3">
            {streak ? <StreakBadge current={streak.current} /> : null}
            <details className="relative">
            <summary
              aria-label="Account menu"
              className="flex cursor-pointer list-none items-center gap-2 rounded-small px-2 py-1 hover:bg-muted"
            >
              {user.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- remote GitHub avatar, 28px, no layout shift
                <img src={user.image} alt="" width={28} height={28} className="rounded-full" />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex size-7 items-center justify-center rounded-full bg-primary text-caption font-semibold text-primary-foreground"
                >
                  {initials(user.profile.displayName)}
                </span>
              )}
              <span className="text-caption">{user.profile.displayName}</span>
            </summary>
            <div className="absolute right-0 z-40 mt-2 flex w-44 flex-col gap-1 rounded-base border border-border bg-surface p-2 shadow-md">
              <Link href="/settings" className="rounded-small px-2 py-1 text-body hover:bg-muted">
                Settings
              </Link>
              <form action={signOutAction}>
                <Button type="submit" variant="ghost" size="sm" className="w-full justify-start">
                  Sign out
                </Button>
              </form>
            </div>
            </details>
          </div>
        ) : (
          <Link href="/signin" prefetch={false} className="rounded-small text-body underline">
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
