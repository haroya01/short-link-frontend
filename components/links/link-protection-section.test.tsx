import React, { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ getLinkDetail: vi.fn(), setLinkProtection: vi.fn() }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/lib/api/links", () => api);
vi.mock("@/components/ui/toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/lib/error-messages", () => ({ useApiErrorMessage: () => (_e: unknown, fallback: string) => fallback }));

import { LinkProtectionSection } from "./link-protection-section";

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
  vi.clearAllMocks();
});

const saveButton = () => [...container.querySelectorAll("button")].find((b) => b.textContent === "save")!;

async function setValue(input: HTMLInputElement, value: string) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

it("keeps its title and the max views field in the settings tab", async () => {
  api.getLinkDetail.mockResolvedValue({ passwordProtected: false, maxViews: 5, viewCount: 2 });
  await act(async () => root.render(createElement(LinkProtectionSection, { shortCode: "abc" })));

  expect(container.querySelector("h2")?.textContent).toBe("title");
  expect(container.querySelector<HTMLInputElement>('input[type="number"]')?.value).toBe("5");
});

it("embedded, shows the password alone and keeps the stored max views on save", async () => {
  const reported: boolean[] = [];
  api.getLinkDetail.mockResolvedValue({ passwordProtected: false, maxViews: 5, viewCount: 2 });
  api.setLinkProtection.mockResolvedValue({ shortCode: "abc", passwordProtected: true, maxViews: 5, viewCount: 2 });
  await act(async () =>
    root.render(
      createElement(LinkProtectionSection, {
        shortCode: "abc",
        embedded: true,
        onProtectedChange: (next: boolean) => reported.push(next),
      }),
    ),
  );

  expect(container.querySelector("h2")).toBeNull();
  expect(container.querySelector('input[type="number"]')).toBeNull();
  const password = container.querySelector<HTMLInputElement>('input[autocomplete="new-password"]')!;
  expect(password.getAttribute("aria-label")).toBe("protection.passwordLabel");

  await setValue(password, "open-sesame");
  await act(async () => saveButton().click());

  expect(api.setLinkProtection).toHaveBeenCalledWith("abc", { password: "open-sesame", maxViews: 5 });
  expect(reported).toEqual([false, true]);
});
