import { z } from "zod";

export const TARGET_ROLES = ["interview", "growth", "curious"] as const;
export type TargetRole = (typeof TARGET_ROLES)[number];

export const DISPLAY_NAME_MAX = 80;
export const WEEKLY_GOAL_MIN = 15;
export const WEEKLY_GOAL_MAX = 600;
export const WEEKLY_GOAL_STEP = 15;

export const profileInputSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Display name is required.")
    .max(DISPLAY_NAME_MAX, `Display name must be ${DISPLAY_NAME_MAX} characters or fewer.`),
  targetRole: z.enum(TARGET_ROLES, { message: "Choose a valid target role." }),
  weeklyGoalMinutes: z.coerce
    .number({ message: "Weekly goal must be a number." })
    .int("Weekly goal must be a whole number.")
    .min(WEEKLY_GOAL_MIN, `Weekly goal must be at least ${WEEKLY_GOAL_MIN} minutes.`)
    .max(WEEKLY_GOAL_MAX, `Weekly goal must be at most ${WEEKLY_GOAL_MAX} minutes.`)
    .refine(
      (value) => value % WEEKLY_GOAL_STEP === 0,
      `Weekly goal must be a multiple of ${WEEKLY_GOAL_STEP} minutes.`,
    ),
});

export type ProfileInput = z.infer<typeof profileInputSchema>;

export function defaultDisplayName(
  name: string | null | undefined,
  email: string | null | undefined,
): string {
  const candidate = name?.trim() || email?.split("@")[0]?.trim() || "Learner";
  return candidate.slice(0, DISPLAY_NAME_MAX);
}
