import { expect, test } from "@playwright/test";

import { deleteUser, seedUser, signInAs } from "./helpers/db";

const DESIGN = "/challenges/url-shortener/design";

test("anonymous dashboard redirects to sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/signin\?callbackUrl=%2Fdashboard/);
});

test("empty dashboard shows nine competencies and the start state", async ({ page }) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.goto("/dashboard");

    await expect(page.getByText("0 / 100")).toBeVisible();
    await expect(page.getByText("Foundation").first()).toBeVisible();
    await expect(
      page.getByRole("list", { name: "Competency mastery" }).locator("li"),
    ).toHaveCount(9);
    await expect(page.getByRole("link", { name: "Start with the foundations" })).toHaveAttribute(
      "href",
      "/challenges/url-shortener",
    );
  } finally {
    await deleteUser(user.id);
  }
});

test("a submission moves readiness above zero and appears in recent attempts", async ({ page }) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.goto(DESIGN);

    for (const kind of ["gateway", "service", "cache"]) {
      await page.getByRole("button", { name: `Add ${kind}` }).click();
    }
    await expect(page.getByText(/^Saved /)).toBeVisible({ timeout: 8000 });
    await page.getByRole("button", { name: "Submit design" }).click();
    await page.getByRole("button", { name: "Confirm submit" }).click();
    await expect(page).toHaveURL(/\/attempts\/[0-9a-f-]+/);

    await page.goto("/dashboard");
    await expect(page.getByText("27 / 100")).toBeVisible();
    await expect(page.getByText("60 / 100")).toBeVisible();
    await expect(page.getByRole("link", { name: /Design a URL shortener/ })).toBeVisible();
  } finally {
    await deleteUser(user.id);
  }
});
