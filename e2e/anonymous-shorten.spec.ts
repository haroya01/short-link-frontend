import { expect, test } from "@playwright/test";
import { mockAnonymousShorten } from "./helpers/mock-shorten";

test.describe("anonymous shorten flow", () => {
  test.beforeEach(async ({ page }) => {
    await mockAnonymousShorten(page);
  });

  test("home page renders hero and form", async ({ page }) => {
    await page.goto("/ko");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByPlaceholder("긴 주소 붙여넣기").filter({ visible: true })).toBeVisible();
  });

  test("shortens a valid URL and answers on the line", async ({ page }) => {
    await page.goto("/ko");
    const input = page.getByPlaceholder("긴 주소 붙여넣기").filter({ visible: true });
    await input.fill("https://example.com/playwright-test");
    await page.getByRole("button", { name: "단축하기" }).click();

    // 답 줄 — 카드가 아니라 입력 줄 자리에 짧은 주소가 내려앉는다.
    const line = page.getByTestId("result-line").first();
    await expect(line).toBeVisible({ timeout: 10000 });
    const resultLink = line.locator("a", { hasText: /\/[0-9A-Za-z]{7}/ }).first();
    await expect(resultLink).toBeVisible();
    await expect(page.getByRole("button", { name: "복사" }).first()).toBeVisible();
    // 짧은 주소 자체가 새 탭으로 여는 링크라 별도 '열기'는 없다.
    await expect(resultLink).toHaveAttribute("target", "_blank");
    await expect(page.getByRole("link", { name: "열기" })).toHaveCount(0);

    const href = await resultLink.getAttribute("href");
    expect(href).toMatch(/\/[0-9A-Za-z]{7}$/);
  });

  test("pasting only fills the field — shortening waits for the button", async ({ page }) => {
    let created = 0;
    page.on("request", (request) => {
      if (request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/links") created += 1;
    });
    await page.goto("/ko");
    const input = page.getByPlaceholder("긴 주소 붙여넣기").filter({ visible: true });
    await input.focus();
    await page.evaluate(() => {
      const data = new DataTransfer();
      data.setData("text/plain", "이거 봐 https://example.com/pasted 좋더라");
      document.activeElement?.dispatchEvent(
        new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
      );
    });

    // 공유 문구째 붙어도 칸엔 주소만, 그리고 아직 아무것도 만들지 않는다(옵션을 고를 틈).
    await expect(input).toHaveValue("https://example.com/pasted");
    await page.waitForTimeout(600);
    expect(created).toBe(0);
    await expect(page.getByTestId("result-line")).toHaveCount(0);

    await page.getByRole("button", { name: "단축하기" }).click();
    await expect(page.getByTestId("result-line").first()).toBeVisible({ timeout: 10000 });
    expect(created).toBe(1);
  });

  test("rejects empty URL with inline error", async ({ page }) => {
    await page.goto("/ko");
    await page.getByRole("button", { name: "단축하기" }).click();
    await expect(page.getByText("URL을 입력해 주세요.")).toBeVisible();
  });

  test("rejects non-http URL with inline error", async ({ page }) => {
    await page.goto("/ko");
    await page.getByPlaceholder("긴 주소 붙여넣기").filter({ visible: true }).fill("ftp://example.com");
    await page.getByRole("button", { name: "단축하기" }).click();
    await expect(
      page.getByText(/http:\/\/ 또는 https:\/\/.*올바른 URL/),
    ).toBeVisible();
  });

  test("an address typed without http is shortened as https", async ({ page }) => {
    const sent: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/links") sent.push(request.postDataJSON().url);
    });
    await page.goto("/ko");
    const input = page.getByPlaceholder("긴 주소 붙여넣기").filter({ visible: true });
    await input.fill("www.example.com/some/path");
    await input.press("Enter");
    await expect(page.getByTestId("result-line").first()).toBeVisible({ timeout: 10000 });
    expect(sent).toEqual(["https://www.example.com/some/path"]);
  });

  test("text that is not an address gets the form's own message, not the browser's bubble", async ({ page }) => {
    let created = 0;
    page.on("request", (request) => {
      if (request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/links") created += 1;
    });
    await page.goto("/ko");
    const input = page.getByPlaceholder("긴 주소 붙여넣기").filter({ visible: true });
    await input.fill("not a url");
    await input.press("Enter");
    await expect(page.getByRole("alert").filter({ hasText: /http:\/\/ 또는 https:\/\/.*올바른 URL/ })).toBeVisible();
    expect(created).toBe(0);
  });

  test("whispers expiry + signup for anonymous user", async ({ page }) => {
    await page.goto("/ko");
    await page.getByPlaceholder("긴 주소 붙여넣기").filter({ visible: true }).fill("https://example.com/cta-test");
    await page.getByRole("button", { name: "단축하기" }).click();
    // 속삭임 행 — 24h 만료 안내와 보관 유도가 답 줄 아래 한 줄로.
    await expect(page.getByText(/24시간 후 만료/)).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("link", { name: /로그인하고 통계 보관하기/ })).toBeVisible();
  });

  test("advanced section is hidden for anonymous (auth-only customCode / expiry)", async ({
    page,
  }) => {
    await page.goto("/ko");
    await expect(page.locator("#shorten-advanced-section")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /고급 옵션|Advanced|詳細/i })).toHaveCount(0);
  });
});
