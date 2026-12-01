import { expect, test } from "@playwright/test";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test("learn index shows the module card with counts", async ({ page }) => {
  await page.goto("/learn");

  await expect(page.getByRole("heading", { level: 1, name: "Learn" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Foundations" })).toBeVisible();
  await expect(page.getByText("2 lessons · 14 min")).toBeVisible();
  await expect(page.getByText("scalability").first()).toBeVisible();
});

test("module page lists lessons in order and links Start to the first one", async ({ page }) => {
  await page.goto("/learn/01-foundations");

  await expect(page.locator("ol > li")).toHaveCount(2);
  await expect(page.locator("ol > li").first()).toContainText("Latency numbers every engineer should know");
  await expect(page.locator("ol > li").last()).toContainText("Back-of-the-envelope capacity estimation");
  await expect(page.getByRole("link", { name: "Start" })).toHaveAttribute(
    "href",
    "/learn/01-foundations/01-latency-numbers",
  );
});

test("unknown module and lesson return 404", async ({ page }) => {
  const moduleResponse = await page.goto("/learn/does-not-exist");
  expect(moduleResponse?.status()).toBe(404);

  const lessonResponse = await page.goto("/learn/01-foundations/does-not-exist");
  expect(lessonResponse?.status()).toBe(404);
});

test("lesson page has breadcrumb, TOC, reading time and next link", async ({ page }) => {
  await page.goto("/learn/01-foundations/01-latency-numbers");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("Latency numbers");
  await expect(page.getByText(/min read/)).toBeVisible();

  const toc = page.getByRole("navigation", { name: "On this page" });
  await expect(toc).toBeVisible();
  await expect(toc.getByRole("link")).toHaveCount(5);
  await expect(toc.getByRole("link", { name: "Why the numbers matter" })).toHaveAttribute(
    "href",
    "#why-the-numbers-matter",
  );

  await expect(page.getByRole("link", { name: /Back-of-the-envelope capacity estimation/ })).toBeVisible();
});

test("copy button copies the code block", async ({ page }) => {
  await page.goto("/learn/01-foundations/01-latency-numbers");

  await page.getByRole("button", { name: "Copy" }).first().click();
  await expect(page.getByRole("button", { name: "Copied" }).first()).toBeVisible();

  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain("L1 cache reference");
});

test("no horizontal scroll at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/learn/01-foundations/01-latency-numbers");

  const widths = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(widths.scroll).toBe(widths.client);
});

test("reduced motion disables smooth scrolling", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/learn/01-foundations/01-latency-numbers");

  const behavior = await page.evaluate(
    () => getComputedStyle(document.documentElement).scrollBehavior,
  );
  expect(behavior).toBe("auto");
});
