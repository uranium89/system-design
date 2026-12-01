import { expect, test } from "@playwright/test";

import { countLessonProgress, deleteUser, seedUser, signInAs } from "./helpers/db";

const LESSON_PATH = "/learn/01-foundations/01-latency-numbers";
const LESSON_ID = "01-foundations/01-latency-numbers";
const MODULE_PATH = "/learn/01-foundations";

test("completing a lesson persists, updates module progress, and unmarking removes it", async ({
  page,
}) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.goto(LESSON_PATH);

    await page.getByRole("button", { name: "Mark as complete" }).click();
    await expect(page.getByRole("button", { name: "Completed" })).toBeVisible();
    await expect.poll(() => countLessonProgress(user.id, LESSON_ID)).toBe(1);

    await page.reload();
    await expect(page.getByRole("button", { name: "Completed" })).toBeVisible();

    await page.goto(MODULE_PATH);
    await expect(page.getByText("1 / 2 · 50%")).toBeVisible();

    await page.goto(LESSON_PATH);
    await page.getByRole("button", { name: "Completed" }).click();
    await expect(page.getByRole("button", { name: "Mark as complete" })).toBeVisible();
    await expect.poll(() => countLessonProgress(user.id, LESSON_ID)).toBe(0);

    await page.goto(MODULE_PATH);
    await expect(page.getByText("0 / 2 · 0%")).toBeVisible();
  } finally {
    await deleteUser(user.id);
  }
});

test("the header shows a one-day streak after a completion", async ({ page }) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.goto(LESSON_PATH);
    await page.getByRole("button", { name: "Mark as complete" }).click();
    await expect(page.getByRole("button", { name: "Completed" })).toBeVisible();

    await page.goto("/");
    await expect(page.getByText("1 day streak")).toBeVisible();
  } finally {
    await deleteUser(user.id);
  }
});

test("anonymous users are offered a sign-in link instead of the toggle", async ({ page }) => {
  await page.goto(LESSON_PATH);

  const link = page.getByRole("link", { name: "Sign in to track progress" });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", /\/signin\?callbackUrl=%2Flearn%2F01-foundations/);
  await expect(page.getByRole("button", { name: "Mark as complete" })).toHaveCount(0);
});
