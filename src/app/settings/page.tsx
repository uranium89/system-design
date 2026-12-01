import type { Metadata } from "next";

import { requireUser } from "@/lib/auth/session";

import { ProfileForm } from "./profile-form";

export const metadata: Metadata = {
  title: "Settings",
  description: "Edit your display name, target role and weekly study goal.",
};

export default async function SettingsPage() {
  const user = await requireUser("/settings");

  return (
    <div className="flex flex-col gap-section">
      <div className="flex flex-col gap-1">
        <h1 className="text-display font-semibold tracking-tight">Settings</h1>
        <p className="text-body text-muted-foreground">Signed in as {user.email}</p>
      </div>
      <ProfileForm profile={user.profile} />
    </div>
  );
}
