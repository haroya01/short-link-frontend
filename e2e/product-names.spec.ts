import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 900 } });

test("the blog header is kurl, and its switch leads to kurl 링크", async ({ page }) => {
  await page.goto("/ko/blog");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "kurl", exact: true })).toHaveAttribute("href", "/blog-preview");
  await expect(header.locator("[data-wordmark]:visible").first()).toHaveText("kurl");
  await expect(header.getByRole("link", { name: "kurl 링크", exact: true })).toHaveAttribute("href", "/");
});

test("the link tool's switch leads to kurl", async ({ page }) => {
  await page.goto("/ko/dashboard");
  await expect(page.getByRole("banner").locator('a[href="/blog-preview"]:visible')).toHaveText("kurl");
});

test("the app list names the two apps kurl 링크 and kurl", async ({ page }) => {
  await page.goto("/ko/more");
  await expect(page.getByRole("link", { name: "kurl 링크 앱", exact: true })).toHaveAttribute("href", /id6784306356$/);
  await expect(page.getByRole("link", { name: "kurl 앱", exact: true })).toHaveAttribute("href", /id6780944983$/);
});

test("the switch names kurl links in each language", async ({ page }) => {
  for (const [locale, name] of [
    ["en", "kurl links"],
    ["ja", "kurl リンク"],
  ] as const) {
    await page.goto(`/${locale}/blog`);
    await expect(page.getByRole("banner").getByRole("link", { name, exact: true })).toHaveAttribute("href", "/");
  }
});

test.describe("signed out", () => {
  test.beforeEach(async ({ context }) => {
    await context.addInitScript(() => window.localStorage.setItem("kurl:mock-signed-out", "1"));
  });

  test("the blog sign-in asks to sign in to kurl", async ({ page }) => {
    await page.goto("/ko/blog/login");
    await expect(page.getByRole("heading", { level: 1, name: "kurl에 로그인", exact: true })).toBeVisible();
    await expect(page).toHaveTitle("로그인하고 글쓰기 · kurl");
    await expect(page.getByRole("link", { name: "kurl", exact: true })).toHaveAttribute("href", "/blog-preview");
  });
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the account sheet opens under kurl and switches to kurl 링크 without widening the page", async ({ page }) => {
    await page.goto("/ko/blog");
    await page.getByRole("button", { name: "계정", exact: true }).click();
    const sheet = page.getByRole("dialog", { name: "계정" });
    await expect(sheet.getByRole("link", { name: "kurl", exact: true })).toBeVisible();
    await expect(sheet.getByRole("link", { name: "kurl 링크", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });

  test("the writing workspace keeps its header inside the screen with the longer switch name", async ({ page }) => {
    for (const locale of ["ko", "ja", "hi"]) {
      await page.goto(`/${locale}/blog/write`);
      const header = page.getByRole("banner");
      const toLinks = header.locator('a[href="/"]:visible').filter({ hasText: "kurl" });
      await expect(toLinks).toBeVisible();
      const box = await toLinks.boundingBox();
      expect(box!.x + box!.width).toBeLessThanOrEqual(390);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
  });
});
