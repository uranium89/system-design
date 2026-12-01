import { expect, test } from "@playwright/test";

import { countScoresForUser, deleteUser, seedUser, signInAs } from "./helpers/db";

const DESIGN = "/challenges/url-shortener/design";

async function addNodes(page: import("@playwright/test").Page, kinds: string[]) {
  for (const kind of kinds) {
    await page.getByRole("button", { name: `Add ${kind}` }).click();
  }
  await expect(page.getByText(/^Saved /)).toBeVisible({ timeout: 8000 });
}

test("submit a design, read the report, retry, and see the read-only canvas", async ({ page }) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.goto(DESIGN);
    await addNodes(page, ["gateway", "service", "cache"]);

    await page.getByRole("button", { name: "Submit design" }).click();
    await expect(page.getByText("You can't edit this attempt after submitting.")).toBeVisible();
    await page.getByRole("button", { name: "Confirm submit" }).click();

    await expect(page).toHaveURL(/\/challenges\/url-shortener\/attempts\/[0-9a-f-]+/);
    await expect(page.getByText("60 / 100")).toBeVisible();
    await expect(page.getByText("Practicing")).toBeVisible();
    await expect(page.getByRole("region", { name: "Checks" }).locator("ol > li")).toHaveCount(6);

    await page.goto(DESIGN);
    await expect(page.getByText("This attempt has been submitted and is read-only.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add client" })).toHaveCount(0);

    await page.goBack();
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page).toHaveURL(/\/challenges\/url-shortener\/design$/);
    await expect(page.locator(".react-flow__node")).toHaveCount(0);
  } finally {
    await deleteUser(user.id);
  }
});

test("an empty design cannot be submitted", async ({ page }) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.goto(DESIGN);

    await page.getByRole("button", { name: "Submit design" }).click();
    await page.getByRole("button", { name: "Confirm submit" }).click();
    await expect(page.getByText("Add at least one node before submitting.")).toBeVisible();
    expect(await countScoresForUser(user.id)).toBe(0);
  } finally {
    await deleteUser(user.id);
  }
});

test("another user's report returns 404", async ({ page }) => {
  const owner = await seedUser();
  const other = await seedUser();
  try {
    await signInAs(page, owner);
    await page.goto(DESIGN);
    await addNodes(page, ["gateway"]);
    await page.getByRole("button", { name: "Submit design" }).click();
    await page.getByRole("button", { name: "Confirm submit" }).click();
    await expect(page).toHaveURL(/\/attempts\/[0-9a-f-]+/);
    const reportUrl = page.url();

    await signInAs(page, other);
    const response = await page.goto(reportUrl);
    expect(response?.status()).toBe(404);
  } finally {
    await deleteUser(owner.id);
    await deleteUser(other.id);
  }
});
