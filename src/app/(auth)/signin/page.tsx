import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { safeCallbackUrl } from "@/lib/auth/callback";

import { signInWithGitHub } from "../actions";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in with GitHub to keep your progress, attempts and scores.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <h1 className="text-display font-semibold tracking-tight">Sign in</h1>
      <Card>
        <CardTitle>Continue with GitHub</CardTitle>
        <CardDescription className="mb-4">
          Your account keeps lesson progress, design attempts and scores. It stores your GitHub
          name, email and avatar — nothing else, and no repository access.
        </CardDescription>
        <form action={signInWithGitHub}>
          <input type="hidden" name="callbackUrl" value={callbackUrl} />
          <Button type="submit" className="w-full">
            Continue with GitHub
          </Button>
        </form>
      </Card>
      <p className="text-caption text-muted-foreground">
        Prefer to look around first?{" "}
        <Link href="/" prefetch={false} className="underline">
          Back to the home page
        </Link>
        .
      </p>
    </div>
  );
}
