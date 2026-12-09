import { expect, test } from "@playwright/test";

test("an author home names itself without a trailing slash, so the canonical is not a redirect", async ({ page, request }) => {
  await page.goto("/ko/p/dohyun");
  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(canonical).toMatch(/\/@dohyun$/);
  const og = await page.locator('meta[property="og:url"]').getAttribute("content");
  expect(og).toBe(canonical);
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.join("\n")).not.toContain("@dohyun/\"");

  const slashed = await request.get("/ko/p/dohyun/", { maxRedirects: 0 });
  expect([301, 307, 308]).toContain(slashed.status());
});

test("the blog home calls itself kurl, once, with the same line in the tab and in shared cards", async ({ page }) => {
  await page.goto("/ko/blog");
  await expect(page).toHaveTitle("kurl · 다른 서버와 이어지는 글과 노트");
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "kurl");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "kurl · 다른 서버와 이어지는 글과 노트");
  await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute("content", "kurl · 다른 서버와 이어지는 글과 노트");
  const description = "kurl과 마스토돈 같은 다른 서버 사람들이 쓴 글과 노트를 읽고, 밑줄 친 문장을 컬렉션으로 엮어 둘 수 있어요.";
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", description);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", description);

  await page.goto("/en/blog");
  await expect(page).toHaveTitle("kurl · Posts & notes on the fediverse");
});

test("a blog screen with no description of its own describes kurl, not the link tool", async ({ page }) => {
  await page.goto("/ko/blog/explore");
  await expect(page).toHaveTitle("둘러보기 · kurl");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /^kurl과 마스토돈 같은 다른 서버 사람들이 쓴 글과 노트/);
});
