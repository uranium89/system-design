import { randomBytes, randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import postgres from "postgres";

const url = process.env.DATABASE_URL ?? "postgresql://localhost:5432/system_design";

export const SESSION_COOKIE = "authjs.session-token";

function client() {
  return postgres(url, { max: 1 });
}

export interface SeededUser {
  id: string;
  email: string;
  sessionToken: string;
}

export interface SeedOptions {
  displayName?: string;
  targetRole?: string;
  weeklyGoalMinutes?: number;
  withProfile?: boolean;
}

export async function seedUser(options: SeedOptions = {}): Promise<SeededUser> {
  const sql = client();
  const id = randomUUID();
  const email = `e2e-${id}@example.test`;
  const sessionToken = randomBytes(32).toString("base64url");

  try {
    await sql`insert into users (id, name, email) values (${id}, ${"E2E Learner"}, ${email})`;
    if (options.withProfile !== false) {
      await sql`
        insert into profiles (user_id, display_name, target_role, weekly_goal_minutes)
        values (
          ${id},
          ${options.displayName ?? "E2E Learner"},
          ${options.targetRole ?? "interview"},
          ${options.weeklyGoalMinutes ?? 60}
        )
      `;
    }
    await sql`
      insert into sessions (session_token, user_id, expires)
      values (${sessionToken}, ${id}, ${new Date(Date.now() + 86_400_000)})
    `;
  } finally {
    await sql.end({ timeout: 5 });
  }

  return { id, email, sessionToken };
}

export async function signInAs(page: Page, user: SeededUser): Promise<void> {
  await page.context().addCookies([
    {
      name: SESSION_COOKIE,
      value: user.sessionToken,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
      secure: false,
    },
  ]);
}

export async function getProfile(userId: string): Promise<{
  displayName: string;
  targetRole: string;
  weeklyGoalMinutes: number;
} | null> {
  const sql = client();
  try {
    const rows = await sql<
      { display_name: string; target_role: string; weekly_goal_minutes: number }[]
    >`select display_name, target_role, weekly_goal_minutes from profiles where user_id = ${userId}`;
    const row = rows[0];
    return row
      ? {
          displayName: row.display_name,
          targetRole: row.target_role,
          weeklyGoalMinutes: row.weekly_goal_minutes,
        }
      : null;
  } finally {
    await sql.end({ timeout: 5 });
  }
}

export async function countProfiles(userId: string): Promise<number> {
  const sql = client();
  try {
    const rows = await sql<{ count: string }[]>`
      select count(*)::text as count from profiles where user_id = ${userId}
    `;
    return Number(rows[0]?.count ?? "0");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

export async function countSessions(userId: string): Promise<number> {
  const sql = client();
  try {
    const rows = await sql<{ count: string }[]>`
      select count(*)::text as count from sessions where user_id = ${userId}
    `;
    return Number(rows[0]?.count ?? "0");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

export async function countLessonProgress(userId: string, lessonId: string): Promise<number> {
  const sql = client();
  try {
    const rows = await sql<{ count: string }[]>`
      select count(*)::text as count from lesson_progress
      where user_id = ${userId} and lesson_id = ${lessonId}
    `;
    return Number(rows[0]?.count ?? "0");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

export async function countDraftAttempts(userId: string, challengeId: string): Promise<number> {
  const sql = client();
  try {
    const rows = await sql<{ count: string }[]>`
      select count(*)::text as count from attempts
      where user_id = ${userId} and challenge_id = ${challengeId} and status = 'draft'
    `;
    return Number(rows[0]?.count ?? "0");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

export async function countScoresForUser(userId: string): Promise<number> {
  const sql = client();
  try {
    const rows = await sql<{ count: string }[]>`
      select count(*)::text as count
      from attempt_scores s
      join attempts a on a.id = s.attempt_id
      where a.user_id = ${userId}
    `;
    return Number(rows[0]?.count ?? "0");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

export async function deleteUser(userId: string): Promise<void> {
  const sql = client();
  try {
    await sql`delete from users where id = ${userId}`;
  } finally {
    await sql.end({ timeout: 5 });
  }
}
