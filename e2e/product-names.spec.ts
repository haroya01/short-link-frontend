import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 900 } });

test("the blog header is kurl, and its switch leads to kurl.me", async ({ page }) => {
  await page.goto("/ko/blog");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "kurl", exact: true })).toHaveAttribute("href", "/blog-preview");
  await expect(header.locator("[data-wordmark]:visible").first()).toHaveText("kurl");
  await expect(header.getByRole("link", { name: "kurl.me", exact: true })).toHaveAttribute("href", "/");
});

test("the link tool header is kurl.me, and its switch leads to kurl", async ({ page }) => {
  await page.goto("/ko/dashboard");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "kurl.me", exact: true })).toHaveAttribute("href", "/ko/dashboard");
  await expect(header.locator("[data-wordmark]:visible").first()).toHaveText("kurl.me");
  await expect(header.locator('a[href="/blog-preview"]:visible')).toHaveText("kurl");
  await expect(page).toHaveTitle("내 링크 · kurl.me");
});

test("the app list names the two apps kurl.me and kurl", async ({ page }) => {
  await page.goto("/ko/more");
  await expect(page.getByRole("link", { name: "kurl.me 앱", exact: true })).toHaveAttribute("href", /id6784306356$/);
  await expect(page.getByRole("link", { name: "kurl 앱", exact: true })).toHaveAttribute("href", /id6780944983$/);
});

test("the names stay the same letters in every language", async ({ page }) => {
  for (const locale of ["en", "ja", "vi", "hi"]) {
    await page.goto(`/${locale}/blog`);
    const header = page.getByRole("banner");
    await expect(header.locator("[data-wordmark]:visible").first()).toHaveText("kurl");
    await expect(header.getByRole("link", { name: "kurl.me", exact: true })).toHaveAttribute("href", "/");
  }
});

test("a short link card in a post sends its reader to kurl.me for the full stats", async ({ page }) => {
  await page.route("**/api/v1/links/*/public-stats", (route) =>
    route.fulfill({
      json: {
        shortCode: "abc123",
        totalClicks: 128,
        countryClicks: [{ country: "KR", count: 80 }],
        deviceClicks: [{ device: "MOBILE", count: 90 }],
        dailyClicks: [
          { date: "2026-11-10", count: 3 },
          { date: "2026-11-11", count: 5 },
        ],
      },
    }),
  );
  await page.goto("/ko/p/dohyun/nextjs-14-app-router-blog");
  await expect(page.getByRole("link", { name: "kurl.me에서 전체 통계 보기" })).toHaveAttribute("href", "/stats/abc123/public");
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

  test("the link tool's first screen and sign-in carry kurl.me", async ({ page }) => {
    await page.goto("/ko");
    await expect(page).toHaveTitle("kurl.me · URL 단축과 클릭 분석");
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "kurl.me");
    await expect(page.getByRole("banner").locator("[data-wordmark]:visible").first()).toHaveText("kurl.me");
    await page.goto("/ko/login");
    await expect(page).toHaveTitle("로그인 · kurl.me");
    await expect(page.getByRole("link", { name: "kurl.me", exact: true })).toHaveAttribute("href", "/ko");
  });
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const overflow = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;

  test("the account sheet opens under kurl and switches to kurl.me without widening the page", async ({ page }) => {
    await page.goto("/ko/blog");
    await page.getByRole("button", { name: "계정", exact: true }).click();
    const sheet = page.getByRole("dialog", { name: "계정" });
    await expect(sheet.getByRole("link", { name: "kurl", exact: true })).toBeVisible();
    await expect(sheet.getByRole("link", { name: "kurl.me", exact: true })).toBeVisible();
    expect(await page.evaluate(overflow)).toBeLessThanOrEqual(0);
  });

  test("the writing workspace keeps its header inside the screen with the longer switch name", async ({ page }) => {
    await page.goto("/ko/blog/write");
    const toLinks = page.getByRole("banner").getByRole("link", { name: "kurl.me", exact: true });
    await expect(toLinks).toBeVisible();
    const box = await toLinks.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    expect(await page.evaluate(overflow)).toBeLessThanOrEqual(0);
  });

  test("the link tool header fits the longer wordmark beside the switch", async ({ page }) => {
    await page.goto("/ko/dashboard");
    const header = page.getByRole("banner");
    const mark = await header.locator("[data-wordmark]:visible").first().boundingBox();
    const toBlog = await header.locator('a[href="/blog-preview"]:visible').boundingBox();
    expect(mark!.x + mark!.width).toBeLessThan(toBlog!.x);
    expect(mark!.height).toBeLessThan(30);
    expect(await page.evaluate(overflow)).toBeLessThanOrEqual(0);
  });
});
