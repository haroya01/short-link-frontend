import fs from "fs";
import path from "path";
import { describe, expect, it, vi } from "vitest";
import { blogScreenTitle } from "./blog-screen-title";

type Catalog = { [key: string]: string | Catalog };

vi.mock("next-intl/server", () => ({
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) => {
    const catalog: Catalog = JSON.parse(fs.readFileSync(path.join("messages", `${locale}.json`), "utf8"));
    return (key: string) => {
      const value = `${namespace}.${key}`.split(".").reduce<string | Catalog | undefined>(
        (node, part) => (node && typeof node !== "string" ? node[part] : undefined),
        catalog,
      );
      if (typeof value !== "string") throw new Error(`missing ${locale} ${namespace}.${key}`);
      return value;
    };
  },
}));

const SCREENS: [string, string, string][] = [
  ["postEditor", "myPosts", "내 글"],
  ["blogWorkspace", "settingsTitle", "설정"],
  ["notifications", "title", "알림"],
  ["blogWorkspace", "analyticsTitle", "분석"],
  ["blogWorkspace", "savedTitle", "서재"],
  ["notifications", "followRequestsTitle", "팔로우 요청"],
  ["settings.profile.leads", "title", "수집된 이메일"],
  ["blogWebhooks", "title", "웹훅"],
];

describe("blog screen titles", () => {
  it.each(SCREENS)("%s.%s names its tab after the screen and ends in kurl", async (namespace, key, ko) => {
    const titleFor = blogScreenTitle(namespace, key);
    expect(await titleFor({ params: Promise.resolve({ locale: "ko" }) })).toEqual({ title: `${ko} · kurl` });
    for (const locale of ["en", "ja", "vi", "hi"]) {
      const { title } = await titleFor({ params: Promise.resolve({ locale }) });
      expect(title).toMatch(/^.+ · kurl$/);
    }
  });
});
