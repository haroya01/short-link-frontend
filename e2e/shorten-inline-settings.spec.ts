import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectOnTop, toastBy } from "./helpers/on-top";

async function shorten(page: Page, url: string) {
  await page.getByPlaceholder("긴 주소 붙여넣기").filter({ visible: true }).fill(url);
  await page.getByRole("button", { name: "단축하기" }).click();
  await expect(page.getByTestId("result-line").first().getByTitle(url)).toBeVisible();
}

const chip = (line: Locator, name: string | RegExp) => line.getByRole("button", { name, exact: true });
const panel = (line: Locator, name: string | RegExp) => line.getByRole("region", { name, exact: true });

test.describe("settings right under a new link", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/ko/dashboard");
  });

  test("a password saved under the line locks the link and turns its chip on", async ({ page }) => {
    await shorten(page, "https://example.com/private-deck");
    const line = page.getByTestId("result-line").first();

    const password = chip(line, "비밀번호");
    await expect(password).toHaveAttribute("data-on", "false");
    await expect(password).toHaveCSS("font-weight", "400");
    await expect(line.getByText("비밀번호 걸림")).toHaveCount(0);
    await password.click();

    const field = panel(line, "비밀번호").locator('input[autocomplete="new-password"]');
    await expect(field).toBeFocused();
    await field.fill("open-sesame");
    await field.press("Enter");
    await expectOnTop(toastBy(page, "보호 설정을 저장했어요."));

    const locked = chip(line, "비밀번호 걸림");
    await expect(locked).toHaveAttribute("data-on", "true");
    await expect(locked).toHaveCSS("font-weight", "500");
    await expect(line.getByText("비밀번호 걸림")).toHaveCount(1);

    await line.getByRole("link", { name: "통계", exact: true }).click();
    await page.getByRole("tab", { name: "설정" }).click();
    const protection = page.locator("section", { has: page.getByRole("heading", { name: "보호", exact: true }) });
    await expect(protection.getByPlaceholder("비밀번호가 이미 설정됨 (변경하려면 새 비밀번호 입력)")).toBeVisible();
  });

  test("an expiry, a blocked country and a second destination each show on their chip", async ({ page }) => {
    await shorten(page, "https://example.com/launch");
    const line = page.getByTestId("result-line").first();

    await chip(line, "기간").click();
    await panel(line, "기간").getByRole("switch", { name: "만료" }).click();
    await panel(line, "기간").getByRole("button", { name: "저장" }).click();
    await expectOnTop(toastBy(page, "저장했어요."));
    await expect(chip(line, "기간 설정됨")).toHaveAttribute("data-on", "true");

    await chip(line, "국가 차단").click();
    await expect(panel(line, "기간 설정됨")).toBeHidden();
    const blocked = panel(line, /^국가 차단/);
    await blocked.getByRole("button", { name: "대상 국가" }).click();
    await page.getByPlaceholder("국가 검색").fill("일본");
    await page.getByRole("option", { name: /JP/ }).click();
    await expect(blocked.getByText("JP")).toBeVisible();
    await expect(chip(line, "국가 차단 1")).toHaveAttribute("data-on", "true");

    await chip(line, "목적지 나누기").click();
    await expect(blocked).toBeHidden();
    const destinations = panel(line, /^목적지 나누기/);
    await destinations.getByPlaceholder("https://variant-a.example.com").fill("https://example.com/launch-b");
    await destinations.getByRole("button", { name: "추가", exact: true }).click();
    await expect(destinations.getByText("https://example.com/launch-b")).toBeVisible();
    await expect(chip(line, "목적지 나누기 1")).toHaveAttribute("data-on", "true");
    await expect(destinations.getByText("0.0%")).toHaveCount(0);
  });

  test("only one panel is open across the stacked lines", async ({ page }) => {
    await shorten(page, "https://example.com/first");
    await page.getByRole("button", { name: "다른 주소도 줄이기" }).click();
    await shorten(page, "https://example.com/second");
    const lines = page.getByTestId("result-line");
    await expect(lines).toHaveCount(2);
    const [second, first] = [lines.nth(0), lines.nth(1)];

    await chip(first, "비밀번호").click();
    await expect(panel(first, "비밀번호")).toBeVisible();

    await chip(second, "국가 차단").click();
    await expect(panel(second, "국가 차단")).toBeVisible();
    await expect(panel(first, "비밀번호")).toBeHidden();
    await expect(chip(first, "비밀번호")).toHaveAttribute("aria-expanded", "false");

    await chip(second, "국가 차단").click();
    await expect(panel(second, "국가 차단")).toBeHidden();
  });

  test("a link locked and dated while shortening starts with both chips on and one lock marker", async ({ page }) => {
    await page.getByRole("button", { name: "비밀번호 걸기" }).click();
    await page.getByPlaceholder("링크를 여는 사람이 입력할 비밀번호").fill("open-sesame");
    await page.getByRole("button", { name: "고급 옵션" }).click();
    await page.getByLabel("만료 일시 (선택)").fill("2099-05-01T10:30");
    await shorten(page, "https://example.com/private-deck");
    const line = page.getByTestId("result-line").first();

    await expect(chip(line, "비밀번호 걸림")).toHaveAttribute("data-on", "true");
    await expect(chip(line, "기간 설정됨")).toHaveAttribute("data-on", "true");
    await expect(line.getByText("비밀번호 걸림")).toHaveCount(1);
    await expect(line.locator("svg.lucide-lock")).toHaveCount(0);
  });

  test("at the narrowest width that shows the line, an open panel stays inside the page", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 900 });
    await shorten(page, "https://example.com/launch");
    const line = page.getByTestId("result-line").first();

    for (const name of ["비밀번호", "기간", "목적지 나누기", "국가 차단"]) {
      await chip(line, name).click();
      const box = (await panel(line, name).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(640);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
      ).toBeLessThanOrEqual(0);
    }
  });
});
