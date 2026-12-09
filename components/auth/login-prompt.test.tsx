import React, { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BarChart3 } from "lucide-react";

const auth = vi.hoisted(() => ({ authenticated: false, ready: true, signInWithGoogle: vi.fn() }));
const route = vi.hoisted(() => ({ pathname: "/ko/blog" }));


vi.mock("next-intl", () => ({
  useTranslations: (ns: string) =>
    Object.assign((key: string) => `${ns}.${key}`, { rich: (key: string) => `${ns}.${key}` }),
}));
vi.mock("@/lib/auth", () => ({ useAuth: () => auth }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));
vi.mock("@/components/auth/apple-sign-in-button", () => ({ AppleSignInButton: () => null }));

import { askToSignIn, LoginPromptHost } from "./login-prompt";
import { SignInEmptyState } from "./sign-in-empty-state";

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", (media: string) => ({ matches: false, media, addEventListener() {}, removeEventListener() {} }));
  auth.authenticated = false;
  auth.ready = true;
  route.pathname = "/ko/blog";
  auth.signInWithGoogle.mockReset();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

const sheet = () => document.querySelector<HTMLElement>('[role="dialog"]');
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 300)));

async function ask(reason: Parameters<typeof askToSignIn>[0]) {
  await act(async () => askToSignIn(reason));
}

describe("the one sign-in sheet", () => {
  it("says why in one line and offers Google, nothing else", async () => {
    await act(async () => root.render(createElement(LoginPromptHost)));
    await ask("like");

    const dialog = sheet()!;
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.querySelector("h2")?.textContent).toBe("loginPrompt.like");
    expect(dialog.querySelectorAll("h2, p")).toHaveLength(2);
    const google = [...dialog.querySelectorAll("button")].find((b) => b.textContent === "loginPrompt.google")!;
    await act(async () => google.click());
    expect(auth.signInWithGoogle).toHaveBeenCalledTimes(1);
  });

  it("sends sign-in on to where the asking page said, not back to itself", async () => {
    await act(async () => root.render(createElement(LoginPromptHost)));
    await act(async () => askToSignIn("events", "https://kurl.me/ko/events"));
    const google = [...sheet()!.querySelectorAll("button")].find((b) => b.textContent === "loginPrompt.google")!;
    await act(async () => google.click());
    expect(auth.signInWithGoogle).toHaveBeenCalledWith("https://kurl.me/ko/events");
  });

  it("closes on Escape and on its close button", async () => {
    await act(async () => root.render(createElement(LoginPromptHost)));
    await ask("comment");
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    await settle();
    expect(sheet()).toBeNull();

    await ask("comment");
    const close = sheet()!.querySelector<HTMLButtonElement>('button[aria-label="common.close"]')!;
    await act(async () => close.click());
    await settle();
    expect(sheet()).toBeNull();
  });

  it("never shows to someone already signed in", async () => {
    auth.authenticated = true;
    await act(async () => root.render(createElement(LoginPromptHost)));
    await ask("follow");
    expect(sheet()).toBeNull();
  });

  it("waits until the session is known, then asks only someone who is signed out", async () => {
    auth.ready = false;
    await act(async () => root.render(createElement(LoginPromptHost)));
    await ask("reply");
    expect(sheet()).toBeNull();

    auth.ready = true;
    await act(async () => root.render(createElement(LoginPromptHost)));
    expect(sheet()?.querySelector("h2")?.textContent).toBe("loginPrompt.reply");
  });

  it("carries out an early tap once the person turns out to be signed in, without ever asking", async () => {
    auth.ready = false;
    const then = vi.fn();
    await act(async () => root.render(createElement(LoginPromptHost)));
    await act(async () => askToSignIn("reply", undefined, then));
    expect(sheet()).toBeNull();
    expect(then).not.toHaveBeenCalled();

    auth.ready = true;
    auth.authenticated = true;
    await act(async () => root.render(createElement(LoginPromptHost)));
    await settle();
    expect(sheet()).toBeNull();
    expect(then).toHaveBeenCalledTimes(1);

    await act(async () => root.render(createElement(LoginPromptHost)));
    expect(then).toHaveBeenCalledTimes(1);
  });

  it("a held tap that turns out to be signed out gets the same sheet, with its one line and Google", async () => {
    auth.ready = false;
    await act(async () => root.render(createElement(LoginPromptHost)));
    await ask("like");
    expect(sheet()).toBeNull();

    auth.ready = true;
    await act(async () => root.render(createElement(LoginPromptHost)));
    const dialog = sheet()!;
    expect(dialog.querySelector("h2")?.textContent).toBe("loginPrompt.like");
    const google = [...dialog.querySelectorAll("button")].find((b) => b.textContent === "loginPrompt.google")!;
    await act(async () => google.click());
    expect(auth.signInWithGoogle).toHaveBeenCalledTimes(1);
  });

  it("drops a held tap once the person has moved to another screen, signed in or not", async () => {
    for (const authenticated of [true, false]) {
      auth.ready = false;
      auth.authenticated = false;
      route.pathname = "/ko/blog";
      const then = vi.fn();
      await act(async () => root.render(createElement(LoginPromptHost)));
      await act(async () => askToSignIn("reply", undefined, then));

      route.pathname = "/ko/blog/rooms";
      await act(async () => root.render(createElement(LoginPromptHost)));
      auth.ready = true;
      auth.authenticated = authenticated;
      await act(async () => root.render(createElement(LoginPromptHost)));
      await settle();

      expect(then).not.toHaveBeenCalled();
      expect(sheet()).toBeNull();
    }
  });

  it("keeps a held tap through a change that stays on the same screen", async () => {
    auth.ready = false;
    const then = vi.fn();
    await act(async () => root.render(createElement(LoginPromptHost)));
    await act(async () => askToSignIn("reply", undefined, then));
    await act(async () => root.render(createElement(LoginPromptHost)));

    auth.ready = true;
    auth.authenticated = true;
    await act(async () => root.render(createElement(LoginPromptHost)));
    expect(then).toHaveBeenCalledTimes(1);
  });

  it("leaves an open sheet alone when the screen changes under it", async () => {
    await act(async () => root.render(createElement(LoginPromptHost)));
    await ask("follow");
    expect(sheet()?.querySelector("h2")?.textContent).toBe("loginPrompt.follow");

    route.pathname = "/ko/blog/explore";
    await act(async () => root.render(createElement(LoginPromptHost)));
    expect(sheet()?.querySelector("h2")?.textContent).toBe("loginPrompt.follow");
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    await settle();
  });

  it("a sign-in-only page shows one line and a button that opens the sheet with the same line", async () => {
    await act(async () =>
      root.render(
        createElement("div", null, createElement(SignInEmptyState, { page: true, reason: "stats", icon: BarChart3 }), createElement(LoginPromptHost)),
      ),
    );
    const empty = container.querySelector('[data-testid="sign-in-empty"]')!;
    expect(empty.querySelector("h1")?.textContent).toBe("loginPrompt.stats");
    expect(empty.querySelectorAll("button")).toHaveLength(1);
    expect(empty.querySelectorAll("a")).toHaveLength(0);

    await act(async () => empty.querySelector("button")!.click());
    expect(sheet()?.querySelector("h2")?.textContent).toBe("loginPrompt.stats");
    expect(auth.signInWithGoogle).not.toHaveBeenCalled();
  });
});
