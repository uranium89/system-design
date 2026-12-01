"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";

import { updateProfileAction, type ProfileFormState } from "./actions";

const initialState: ProfileFormState = { ok: false };

const roles = [
  { value: "interview", label: "Preparing for an interview" },
  { value: "growth", label: "Growing on the job" },
  { value: "curious", label: "Curious about system design" },
];

export function ProfileForm({
  profile,
}: {
  profile: { displayName: string; targetRole: string; weeklyGoalMinutes: number };
}) {
  const [state, action, pending] = useActionState(updateProfileAction, initialState);

  return (
    <form action={action} noValidate className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="displayName" className="text-caption font-medium">
          Display name
        </label>
        <input
          id="displayName"
          name="displayName"
          defaultValue={profile.displayName}
          maxLength={200}
          aria-describedby={state.fieldErrors?.displayName ? "displayName-error" : undefined}
          aria-invalid={state.fieldErrors?.displayName ? true : undefined}
          className="h-10 rounded-base border border-border bg-surface px-3"
        />
        {state.fieldErrors?.displayName ? (
          <p id="displayName-error" role="alert" className="text-caption text-destructive">
            {state.fieldErrors.displayName[0]}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="targetRole" className="text-caption font-medium">
          Target role
        </label>
        <select
          id="targetRole"
          name="targetRole"
          defaultValue={profile.targetRole}
          className="h-10 rounded-base border border-border bg-surface px-3"
        >
          {roles.map((role) => (
            <option key={role.value} value={role.value}>
              {role.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="weeklyGoalMinutes" className="text-caption font-medium">
          Weekly goal (minutes)
        </label>
        <input
          id="weeklyGoalMinutes"
          name="weeklyGoalMinutes"
          type="number"
          min={15}
          max={600}
          step={15}
          defaultValue={profile.weeklyGoalMinutes}
          aria-describedby={state.fieldErrors?.weeklyGoalMinutes ? "weeklyGoalMinutes-error" : undefined}
          aria-invalid={state.fieldErrors?.weeklyGoalMinutes ? true : undefined}
          className="h-10 rounded-base border border-border bg-surface px-3"
        />
        {state.fieldErrors?.weeklyGoalMinutes ? (
          <p id="weeklyGoalMinutes-error" role="alert" className="text-caption text-destructive">
            {state.fieldErrors.weeklyGoalMinutes[0]}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save profile"}
        </Button>
        {state.message ? (
          <p role="status" className={state.ok ? "text-caption text-success" : "text-caption text-destructive"}>
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
