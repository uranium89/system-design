import { expect, test } from "@playwright/test";

import { deleteUser, seedUser, signInAs } from "./helpers/db";

const PATH = "/challenges/url-shortener/design";

test("add, label, connect, delete and undo persist through reload", async ({ page }) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.goto(PATH);

    const addGateway = page.getByRole("button", { name: "Add gateway" });
    await addGateway.focus();
    await addGateway.press("Enter");
    await expect(page.locator(".react-flow__node").filter({ hasText: "Gateway" })).toHaveCount(1);
    await expect(page.getByText(/^Saved /)).toBeVisible({ timeout: 8000 });

    await page.reload();
    await expect(page.locator(".react-flow__node").filter({ hasText: "Gateway" })).toHaveCount(1);

    await page.locator(".react-flow__node").filter({ hasText: "Gateway" }).click();
    await page.getByLabel("Label").fill("API gateway");
    await page.getByLabel("Label").press("Tab");
    await expect(page.getByText(/^Saved /)).toBeVisible({ timeout: 8000 });
    await page.reload();
    await expect(page.locator(".react-flow__node").filter({ hasText: "API gateway" })).toHaveCount(1);

    await page.getByRole("button", { name: "Add service" }).click();
    await expect(page.locator(".react-flow__node")).toHaveCount(2);

    await page.locator(".react-flow__node").filter({ hasText: "API gateway" }).click();
    await page.getByLabel("Connect to").selectOption({ label: "Service" });
    await page.getByRole("button", { name: "Connect", exact: true }).click();
    await expect(page.locator(".react-flow__edge")).toHaveCount(1);
    await expect(page.getByText(/^Saved /)).toBeVisible({ timeout: 8000 });

    await page.locator(".react-flow__node").filter({ hasText: "Service" }).click();
    await page.getByRole("button", { name: "Delete node" }).click();
    await expect(page.locator(".react-flow__node")).toHaveCount(1);

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.locator(".react-flow__node")).toHaveCount(2);
  } finally {
    await deleteUser(user.id);
  }
});

test("a failed save shows retry, keeps the graph, and the next change saves", async ({ page }) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.goto(PATH);

    await page.route("**/challenges/url-shortener/design", async (route) => {
      if (route.request().headers()["next-action"]) await route.abort();
      else await route.continue();
    });

    await page.getByRole("button", { name: "Add client" }).click();
    await expect(page.getByText("Not saved — retry")).toBeVisible({ timeout: 8000 });
    await expect(page.locator(".react-flow__node").filter({ hasText: "Client" })).toHaveCount(1);

    await page.unroute("**/challenges/url-shortener/design");
    await page.getByRole("button", { name: "Add cache" }).click();
    await expect(page.getByText(/^Saved /)).toBeVisible({ timeout: 8000 });
    await expect(page.locator(".react-flow__node")).toHaveCount(2);
  } finally {
    await deleteUser(user.id);
  }
});

test("the palette collapses into a drawer and the page fits 360px", async ({ page }) => {
  const user = await seedUser();
  try {
    await signInAs(page, user);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(PATH);

    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(widths.scroll).toBe(widths.client);

    await page.locator("summary").filter({ hasText: "Components" }).click();
    await expect(page.getByRole("button", { name: "Add client" })).toBeVisible();
  } finally {
    await deleteUser(user.id);
  }
});
