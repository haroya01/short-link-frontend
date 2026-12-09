import fs from "fs";
import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 900 } });

type Seen = { at: number; label: string };
type DiagWindow = Window & { __dialogs: Seen[] };

for (const delay of [0, 30, 80, 200, 600]) {
  test(`diag: a tap ${delay}ms after the note shows`, async ({ page }, info) => {
    await page.addInitScript(() => {
      const w = window as Window & { __dialogs: { at: number; label: string }[] };
      w.__dialogs = [];
      new MutationObserver(() => {
        for (const d of document.querySelectorAll('[role="dialog"]')) {
          const label = d.getAttribute("data-testid") || d.getAttribute("aria-label") || (d.textContent || "").trim().slice(0, 40);
          if (!w.__dialogs.some((s) => s.label === label)) w.__dialogs.push({ at: Math.round(performance.now()), label });
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto("/ko/blog");
    await page.locator('article[data-note-id="3"]').first().waitFor({ state: "visible", timeout: 30_000 });
    if (delay > 0) await page.waitForTimeout(delay);
    const tap = await page.locator('[data-note-reply="3"]').first().evaluate((el) => {
      const hydrated = Object.keys(el).some((key) => key.startsWith("__reactProps"));
      (el as HTMLButtonElement).click();
      return { at: Math.round(performance.now()), hydrated };
    });
    await page.waitForTimeout(2500);
    const dialogs = await page.evaluate(() => (window as DiagWindow).__dialogs);
    const replySheetOpenAtEnd = await page.getByTestId("note-reply-dialog").count();
    const line = JSON.stringify({ delay, repeat: info.repeatEachIndex, tap, dialogs, replySheetOpenAtEnd });
    fs.mkdirSync("test-results", { recursive: true });
    fs.appendFileSync("test-results/diag-reply-first-tap.jsonl", `${line}\n`);
    console.log(`DIAG ${line}`);
    expect(tap.at).toBeGreaterThan(0);
  });
}
