import { expect, test } from "@playwright/test";

import { deleteUser, seedUser, signInAs } from "./helpers/db";

const DESIGN = "/challenges/url-shortener/design";

test("share a scored design, view it signed out, revoke it, and keep tokens unique", async ({
  page,
  browser,
}) => {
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

    await page.getByRole("button", { name: "Share design" }).click();
    const linkInput = page.getByLabel("Share link");
    await expect(linkInput).toBeVisible();
    const shareUrl = await linkInput.inputValue();
    expect(shareUrl).toMatch(/\/s\/[A-Za-z0-9_-]{43}$/);

    const anon = await browser.newContext();
    const anonPage = await anon.newPage();

    const response = await anonPage.goto(shareUrl);
    expect(response?.status()).toBe(200);
    await expect(anonPage.getByRole("heading", { level: 1 })).toContainText("Design a URL shortener");
    await expect(anonPage.getByText("60 / 100")).toBeVisible();
    await expect(anonPage.getByRole("button", { name: "Add client" })).toHaveCount(0);
    await expect(anonPage.getByRole("button", { name: "Submit design" })).toHaveCount(0);
    await expect(anonPage.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    const html = await anonPage.content();
    expect(html).not.toContain(user.email);
    expect(html).not.toContain("E2E Learner");
    expect(html).not.toContain(user.id);

    const ogUrl = await anonPage.locator('meta[property="og:image"]').getAttribute("content");
    expect(ogUrl).toBeTruthy();
    const og = await anon.request.get(ogUrl ?? "");
    expect(og.status()).toBe(200);
    expect(og.headers()["content-type"]).toContain("image/png");
    const png = await og.body();
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);

    await page.getByRole("button", { name: "Revoke link" }).click();
    await expect(page.getByText("Not shared.")).toBeVisible();

    const revoked = await anonPage.goto(shareUrl);
    expect(revoked?.status()).toBe(404);
    const revokedBody = await anonPage.textContent("body");
    expect(revokedBody).toContain("404");
    expect(revokedBody).not.toContain("Design a URL shortener");

    await page.getByRole("button", { name: "Share design" }).click();
    await expect(page.getByLabel("Share link")).toHaveValue(shareUrl);
    await page.getByRole("button", { name: "Revoke link" }).click();

    const unknown = await anonPage.goto(`/s/${"a".repeat(43)}`);
    expect(unknown?.status()).toBe(404);
    const unknownBody = await anonPage.textContent("body");
    expect(unknownBody).toContain("404");
    expect(unknownBody).not.toContain("Design a URL shortener");

    await anon.close();
  } finally {
    await deleteUser(user.id);
  }
});
