import { expect, test, type Page } from "@playwright/test";

// mock-on 레인: 목 세션은 @dohyun. 목 피드와 추천 작가에는 아이디가 없는 계정의 글이 한 줄 섞여 있다.
const NAMELESS_TITLE = "이름을 정하지 않은 계정이 올린 글";
const THEIRS = "/ko/p/sora/posthog-funnel";

async function opens(page: Page, path: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const response = await page.goto(path, { waitUntil: "domcontentloaded" });
  expect(response?.status(), path).toBeLessThan(400);
  return errors;
}

test.describe("아이디 없는 작성자가 섞인 목록", () => {
  test("홈 추천과 블로그 탭이 뜨고 그 글은 보이지 않는다", async ({ page }) => {
    for (const path of ["/ko/blog", "/ko/blog?sort=blog"]) {
      const errors = await opens(page, path);
      const feed = page.getByTestId("home-feed");
      await expect(feed).toBeVisible({ timeout: 30_000 });
      await expect(feed.locator("article, [data-post-id]").first()).toBeVisible();
      await expect(page.getByText(NAMELESS_TITLE)).toHaveCount(0);
      await expect(page.getByText("불러오지 못했어요")).toHaveCount(0);
      expect(errors, path).toEqual([]);
    }
  });

  test("태그 화면이 글 목록과 작가 목록을 그린다", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const errors = await opens(page, "/ko/blog/tags/%EA%B0%9C%EB%B0%9C");
    await expect(page.getByRole("heading", { level: 1, name: "개발" })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("link", { name: /Next\.js 14 App Router/ }).first()).toBeVisible();
    await expect(page.getByText(NAMELESS_TITLE)).toHaveCount(0);
    await expect(page.locator('a[href$="/p/null"], a[href$="/@null"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("검색 결과가 뜬다", async ({ page }) => {
    const errors = await opens(page, "/ko/blog?q=%EA%B0%9C%EB%B0%9C");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("검색 결과", { timeout: 30_000 });
    await expect(page.getByRole("link", { name: /Next\.js 14 App Router/ }).first()).toBeVisible();
    await expect(page.getByText(NAMELESS_TITLE)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("둘러보기 사람 갈래의 작가 목록이 뜬다", async ({ page }) => {
    const errors = await opens(page, "/ko/blog/explore?lane=people");
    const writers = page.getByTestId("explore-writers");
    await expect(writers).toBeVisible({ timeout: 30_000 });
    await expect(writers.locator("li").first()).toBeVisible();
    await expect(writers.getByText("@null")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test("글 분석의 유입 도메인과 기기 이름이 번역 키나 서버 값 그대로 나오지 않는다", async ({ page }) => {
  await page.goto("/ko/blog/analytics/7001");
  await expect(page.getByText("유입 도메인")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("직접 유입").first()).toBeVisible();
  await expect(page.getByText("모바일", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/stats\.breakdown/)).toHaveCount(0);
  await expect(page.getByText("mobile", { exact: true })).toHaveCount(0);
});

test.describe("탭 제목", () => {
  for (const [path, title] of [
    ["/ko/blog/notifications", "kurl log"],
    ["/ko/blog/write", "kurl log"],
    ["/ko/p/dohyun/about", "소개 · @dohyun"],
    ["/ko/p/dohyun/collections", "컬렉션 · @dohyun"],
    ["/ko/events/new", "새 모집 만들기 · kurl"],
  ] as const) {
    test(`${path} → ${title}`, async ({ page }) => {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveTitle(title, { timeout: 30_000 });
    });
  }
});

test.describe("390px 글 화면", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("글 끝의 ⋯ → 신고 창과 사유 여섯 개가 화면 안에 있다", async ({ page }) => {
    await page.goto(THEIRS, { waitUntil: "domcontentloaded" });
    const menus = page.getByRole("button", { name: "글 메뉴" });
    await expect(menus.first()).toBeVisible({ timeout: 30_000 });
    const atEnd = menus.nth(1);
    await atEnd.scrollIntoViewIfNeeded();
    await atEnd.click();
    await page.getByRole("menuitem", { name: "신고" }).click();

    const dialog = page.getByRole("dialog", { name: "이 글 신고" });
    await expect(dialog).toBeVisible();
    const radios = dialog.getByRole("radio");
    await expect(radios).toHaveCount(6);
    await expect
      .poll(() =>
        dialog.evaluate((el) => {
          const inside = (r: DOMRect) => r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 && r.bottom <= window.innerHeight;
          return inside(el.getBoundingClientRect()) && [...el.querySelectorAll("input[type=radio]")].every((i) => inside(i.getBoundingClientRect()));
        }),
      )
      .toBe(true);
    await radios.first().check();
    await expect(dialog.getByRole("button", { name: "신고", exact: true })).toBeEnabled();
  });
});

test("링크 보호의 저장은 바꾼 것이 있을 때만 켜진다", async ({ page }) => {
  await page.goto("/ko/stats/spr1ng#settings");
  const save = page.locator("section", { has: page.getByRole("heading", { name: "보호" }) }).getByRole("button", { name: "저장" });
  await expect(save).toBeVisible({ timeout: 30_000 });
  await expect(save).toBeDisabled();
  await page.getByPlaceholder("예: 100").fill("50");
  await expect(save).toBeEnabled();
  await page.getByPlaceholder("예: 100").fill("");
  await expect(save).toBeDisabled();
});

test("프로필 예시의 링크 카드는 만든 적 없는 짧은 주소로 가지 않는다", async ({ page }) => {
  await page.goto("/ko/showcase/haruka.dev", { waitUntil: "domcontentloaded" });
  const cards = page.locator('a[href*="src=profile-"]');
  await expect(cards.first()).toBeVisible({ timeout: 30_000 });
  const hrefs = await cards.evaluateAll((els) => els.map((el) => (el as HTMLAnchorElement).href));
  expect(hrefs.length).toBeGreaterThan(1);
  for (const href of hrefs) {
    const url = new URL(href);
    expect(url.hostname, href).not.toBe("kurl.me");
    expect(url.pathname, href).toBe("/");
  }
});
