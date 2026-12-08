import React, { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const links = vi.hoisted(() => ({
  getLinkDetail: vi.fn(),
  setLinkProtection: vi.fn(),
  setLinkVisitOptions: vi.fn(),
  updateLink: vi.fn(),
}));
const api = vi.hoisted(() => ({
  addDestination: vi.fn(),
  deleteDestination: vi.fn(),
  getBlockedCountries: vi.fn(),
  listDestinations: vi.fn(),
  setBlockedCountries: vi.fn(),
  updateDestination: vi.fn(),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/lib/api/links", () => links);
vi.mock("@/lib/api", () => api);
vi.mock("@/lib/api/links.queries", () => ({ useInvalidateLinks: () => () => Promise.resolve() }));
vi.mock("@/components/ui/toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/components/ui/use-confirm", () => ({ useConfirm: () => [async () => true, null] }));
vi.mock("@/lib/error-messages", () => ({ useApiErrorMessage: () => (_e: unknown, fallback: string) => fallback }));
vi.mock("@/components/links/country-combobox", () => ({
  PICKER_SIZE: { field: "", md: "", sm: "" },
  CountryCombobox: ({ onChange, allowAny }: { onChange: (code: string) => void; allowAny?: boolean }) =>
    allowAny ? null : createElement("button", { type: "button", "data-pick": "JP", onClick: () => onChange("jp") }, "pick"),
}));

import { ResultSettings } from "./result-settings";

const DETAIL = { passwordProtected: false, maxViews: null, viewCount: 0, opensAt: null, expiresAt: null, expiredMessage: null };

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  links.getLinkDetail.mockResolvedValue(DETAIL);
  api.listDestinations.mockResolvedValue([]);
  api.getBlockedCountries.mockResolvedValue("");
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function Harness({ passwordProtected = false, expiryRequested = false }: { passwordProtected?: boolean; expiryRequested?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  return createElement(ResultSettings, {
    result: { shortCode: "abc", shortUrl: "https://kurl.me/abc", claimToken: null, passwordProtected },
    expiryRequested,
    open,
    onOpenChange: setOpen,
  });
}

const chip = (key: string) => container.querySelector<HTMLButtonElement>(`[data-setting="${key}"]`)!;
const panelOf = (key: string) => document.getElementById(chip(key).getAttribute("aria-controls")!)!;
const buttonIn = (el: Element, text: string) => [...el.querySelectorAll("button")].find((b) => b.textContent === text)!;

async function setValue(input: HTMLInputElement, value: string) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

it("asks the server for nothing until a chip is opened", async () => {
  await act(async () => root.render(createElement(Harness)));

  expect(["password", "period", "destinations", "blocked"].map((key) => chip(key).dataset.on)).toEqual([
    "false",
    "false",
    "false",
    "false",
  ]);
  expect(panelOf("password").hasAttribute("inert")).toBe(true);
  expect(links.getLinkDetail).not.toHaveBeenCalled();
  expect(api.listDestinations).not.toHaveBeenCalled();
  expect(api.getBlockedCountries).not.toHaveBeenCalled();
});

it("turns the password chip on once the password is saved", async () => {
  links.setLinkProtection.mockResolvedValue({ shortCode: "abc", passwordProtected: true, maxViews: null, viewCount: 0 });
  await act(async () => root.render(createElement(Harness)));

  await act(async () => chip("password").click());
  expect(chip("password").getAttribute("aria-expanded")).toBe("true");
  expect(panelOf("password").hasAttribute("inert")).toBe(false);
  expect(panelOf("password").querySelector('input[type="number"]')).toBeNull();
  expect(panelOf("password").querySelector("h2")).toBeNull();

  await setValue(panelOf("password").querySelector<HTMLInputElement>('input[autocomplete="new-password"]')!, "open-sesame");
  await act(async () => buttonIn(panelOf("password"), "save").click());

  expect(links.setLinkProtection).toHaveBeenCalledWith("abc", { password: "open-sesame", maxViews: null });
  expect(chip("password").dataset.on).toBe("true");
  expect(chip("password").textContent).toBe("passwordProtected");
});

it("keeps one panel open at a time", async () => {
  await act(async () => root.render(createElement(Harness)));

  await act(async () => chip("password").click());
  await act(async () => chip("blocked").click());

  expect(chip("password").getAttribute("aria-expanded")).toBe("false");
  expect(panelOf("password").hasAttribute("inert")).toBe(true);
  expect(panelOf("blocked").hasAttribute("inert")).toBe(false);

  await act(async () => chip("blocked").click());
  expect(panelOf("blocked").hasAttribute("inert")).toBe(true);
});

it("starts with what was already chosen while shortening", async () => {
  await act(async () => root.render(createElement(Harness, { passwordProtected: true, expiryRequested: true })));

  expect(chip("password").dataset.on).toBe("true");
  expect(chip("password").textContent).toBe("passwordProtected");
  expect(chip("period").dataset.on).toBe("true");
  expect(chip("period").textContent).toBe("settings.periodOn");
});

it("counts blocked countries and added destinations on their chips", async () => {
  api.setBlockedCountries.mockResolvedValue("JP");
  api.addDestination.mockResolvedValue({});
  await act(async () => root.render(createElement(Harness)));

  await act(async () => chip("blocked").click());
  await act(async () => panelOf("blocked").querySelector<HTMLButtonElement>("[data-pick]")!.click());
  expect(api.setBlockedCountries).toHaveBeenCalledWith("abc", "JP");
  expect(chip("blocked").dataset.on).toBe("true");
  expect(chip("blocked").textContent).toBe("settings.blocked 1");

  await act(async () => chip("destinations").click());
  expect(panelOf("destinations").querySelector("h2")).toBeNull();
  api.listDestinations.mockResolvedValue([
    { id: 1, url: "https://b.example.com", weight: 50, label: null, enabled: true, countryCode: null, deviceClass: null, os: null, createdAt: "" },
  ]);
  await setValue(panelOf("destinations").querySelector<HTMLInputElement>('input[type="url"]')!, "https://b.example.com");
  await act(async () => panelOf("destinations").querySelector("form")!.requestSubmit());
  expect(api.addDestination).toHaveBeenCalled();
  expect(chip("destinations").textContent).toBe("settings.destinations 1");
});
