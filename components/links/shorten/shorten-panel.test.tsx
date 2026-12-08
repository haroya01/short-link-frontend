import React, { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/components/links/shorten/form", () => ({ ShortenForm: () => null }));
vi.mock("@/components/links/shorten/result-line", () => ({
  ResultLine: ({ settings }: { settings?: React.ReactNode }) => createElement("div", { "data-line": "" }, settings),
}));
vi.mock("@/lib/recent-links", () => ({ recordRecent: vi.fn() }));

import { ShortenPanel, type ResultSettingsProps, type ShortenedEntry } from "./shorten-panel";

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

const RESULTS: ShortenedEntry[] = ["first", "second"].map((code) => ({
  res: { shortCode: code, shortUrl: `https://kurl.me/${code}`, claimToken: null },
  original: `https://example.com/${code}`,
}));

function Settings({ result, open, onOpenChange }: ResultSettingsProps) {
  return createElement(
    "button",
    { type: "button", "data-code": result.shortCode, "data-open": open ?? "", onClick: () => onOpenChange("password") },
    result.shortCode,
  );
}

const settingsOf = (code: string) => container.querySelector<HTMLButtonElement>(`[data-code="${code}"]`);

function render(authenticated: boolean) {
  return act(async () =>
    root.render(
      createElement(ShortenPanel, { authenticated, ready: true, results: RESULTS, onResultsChange: () => {}, Settings }),
    ),
  );
}

it("opens settings on one stacked line at a time", async () => {
  await render(true);

  await act(async () => settingsOf("first")!.click());
  expect(settingsOf("first")!.dataset.open).toBe("password");
  expect(settingsOf("second")!.dataset.open).toBe("");

  await act(async () => settingsOf("second")!.click());
  expect(settingsOf("first")!.dataset.open).toBe("");
  expect(settingsOf("second")!.dataset.open).toBe("password");
});

it("leaves the signed-out line without settings", async () => {
  await render(false);

  expect(container.querySelectorAll("[data-line]")).toHaveLength(2);
  expect(settingsOf("first")).toBeNull();
});
