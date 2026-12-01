import { expect, test } from "@playwright/test";

import { countDraftAttempts, deleteUser, seedUser, signInAs } from "./helpers/db";

test("catalog shows the sample challenge", async ({ page }) => {
  await page.goto("/challenges");

  await expect(page.getByRole("heading", { level: 1, name: "Challenges" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Design a URL shortener" })).toBeVisible();
  await expect(page.getByText("core · 35 min")).toBeVisible();
  await expect(page.getByText("storage").first()).toBeVisible();
});

test("filters are URL-driven and show an empty state", async ({ page }) => {
  await page.goto("/challenges?difficulty=advanced");
  await expect(page.getByText("No challenges match these filters.")).toBeVisible();

  await page.getByRole("link", { name: "Clear filters" }).last().click();
  await expect(page.getByRole("link", { name: "Design a URL shortener" })).toBeVisible();

  await page.goto("/challenges?competency=storage");
  await expect(page.getByRole("link", { name: "Design a URL shortener" })).toBeVisible();

  await page.goto("/challenges?competency=caching");
  await expect(page.getByText("No challenges match these filters.")).toBeVisible();
});

test("brief shows requirements, targets, constraints and a 100-point rubric", async ({ page }) => {
  await page.goto("/challenges/url-shortener");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("Design a URL shortener");
  await expect(page.getByRole("region", { name: "Requirements" }).locator("li")).toHaveCount(4);
  await expect(page.getByRole("region", { name: "Constraints" }).locator("li")).toHaveCount(3);
  await expect(page.getByRole("region", { name: "Targets" }).locator("tbody tr")).toHaveCount(3);
  await expect(page.getByRole("region", { name: "Rubric" }).locator("ol > li")).toHaveCount(6);
  await expect(page.getByText("Total: 100 points")).toBeVisible();
});

test("signed-out Start redirects to sign-in with the callback", async ({ page }) => {
  await page.goto("/challenges/url-shortener");

  const start = page.getByRole("link", { name: "Start" });
  await expect(start).toHaveAttribute(
    "href",
    "/signin?callbackUrl=%2Fchallenges%2Furl-shortener",
  );
  await start.click();
  await expect(page).toHaveURL(/\/signin\?callbackUrl=%2Fchallenges%2Furl-shortener/);
});

test("signed-in Start creates one draft and shows Continue", async ({ page }) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.goto("/challenges/url-shortener");

    await page.getByRole("button", { name: "Start" }).click();
    await expect(page.getByRole("link", { name: "Continue" })).toBeVisible();
    await expect.poll(() => countDraftAttempts(user.id, "url-shortener")).toBe(1);

    await page.goto("/challenges");
    await expect(page.getByText("In progress")).toBeVisible();
  } finally {
    await deleteUser(user.id);
  }
});

test("unknown challenge returns 404", async ({ page }) => {
  const response = await page.goto("/challenges/nope");
  expect(response?.status()).toBe(404);
});
