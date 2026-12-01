import { expect, test } from "@playwright/test";

import { countProfiles, countSessions, deleteUser, getProfile, seedUser, signInAs } from "./helpers/db";

test("signed-out header and protected route redirect", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();

  await page.goto("/settings");
  await expect(page).toHaveURL(/\/signin\?callbackUrl=%2Fsettings/);
  await expect(page.getByRole("button", { name: "Continue with GitHub" })).toBeVisible();
});

test("first authenticated visit creates exactly one default profile", async ({ page }) => {
  const user = await seedUser({ withProfile: false });
  try {
    await signInAs(page, user);
    await page.goto("/settings");

    await expect(page.getByLabel("Display name")).toHaveValue("E2E Learner");
    const profile = await getProfile(user.id);
    expect(profile).toEqual({
      displayName: "E2E Learner",
      targetRole: "interview",
      weeklyGoalMinutes: 60,
    });

    await page.reload();
    expect(await countProfiles(user.id)).toBe(1);
  } finally {
    await deleteUser(user.id);
  }
});

test("profile edit persists after reload", async ({ page }) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.goto("/settings");

    await page.getByLabel("Display name").fill("Ada Lovelace");
    await page.getByLabel("Target role").selectOption("growth");
    await page.getByLabel("Weekly goal (minutes)").fill("90");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    await page.reload();
    await expect(page.getByLabel("Display name")).toHaveValue("Ada Lovelace");
    await expect(page.getByLabel("Target role")).toHaveValue("growth");
    await expect(page.getByLabel("Weekly goal (minutes)")).toHaveValue("90");
  } finally {
    await deleteUser(user.id);
  }
});

test("invalid profile input is rejected server-side and writes nothing", async ({ page }) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.goto("/settings");

    await page.getByLabel("Weekly goal (minutes)").fill("10");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.locator("#weeklyGoalMinutes-error")).toContainText("at least 15");
    expect((await getProfile(user.id))?.weeklyGoalMinutes).toBe(60);

    await page.getByLabel("Display name").fill("a".repeat(120));
    await page.getByLabel("Weekly goal (minutes)").fill("60");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.locator("#displayName-error")).toContainText("80");
    expect((await getProfile(user.id))?.displayName).toBe("E2E Learner");
  } finally {
    await deleteUser(user.id);
  }
});

test("signing out deletes the session and protects the route again", async ({ page }) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.goto("/settings");
    await expect(page.getByLabel("Account menu")).toBeVisible();

    await page.getByLabel("Account menu").click();
    await page.getByRole("button", { name: "Sign out" }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
    expect(await countSessions(user.id)).toBe(0);

    await page.goto("/settings");
    await expect(page).toHaveURL(/\/signin\?callbackUrl=%2Fsettings/);
  } finally {
    await deleteUser(user.id);
  }
});
