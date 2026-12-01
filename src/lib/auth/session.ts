import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { ensureProfile, getProfile } from "@/db/repositories/profiles";
import type { TargetRole } from "@/lib/auth/profile-schema";

import { safeCallbackUrl } from "./callback";

export interface CurrentUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  profile: {
    displayName: string;
    targetRole: TargetRole;
    weeklyGoalMinutes: number;
  };
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  const userId = session?.user?.id;
  const email = session?.user?.email;

  if (!userId || !email) return null;

  const profile = (await getProfile(userId)) ?? (await ensureProfile(userId, session.user.name, email));

  return {
    id: userId,
    name: session.user.name ?? null,
    email,
    image: session.user.image ?? null,
    profile,
  };
}

export async function requireUser(callbackUrl: string = "/dashboard"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/signin?callbackUrl=${encodeURIComponent(safeCallbackUrl(callbackUrl))}`);
  }
  return user;
}
