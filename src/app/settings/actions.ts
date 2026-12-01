"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { updateProfile } from "@/db/repositories/profiles";
import { profileInputSchema } from "@/lib/auth/profile-schema";
import { getCurrentUser } from "@/lib/auth/session";

export interface ProfileFormState {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
}

export async function updateProfileAction(
  _state: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?callbackUrl=%2Fsettings");

  const parsed = profileInputSchema.safeParse({
    displayName: formData.get("displayName"),
    targetRole: formData.get("targetRole"),
    weeklyGoalMinutes: formData.get("weeklyGoalMinutes"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  await updateProfile(user.id, parsed.data);
  revalidatePath("/settings");
  revalidatePath("/");

  return { ok: true, message: "Saved." };
}
