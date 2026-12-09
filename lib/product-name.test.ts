import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { LINKS_TITLE_TEMPLATE } from "@/lib/page-title";

const LOCALES = ["ko", "en", "ja", "vi", "hi"] as const;
const OLD_NAME = /kurl[\s._-]?(log(?![a-z])|ログ|लॉग)|컬로그/i;
const ROOTS = ["app", "components", "hooks", "lib", "modules", "e2e", "i18n"];
const SELF = path.join("lib", "product-name.test.ts");

const LINKS_NAME = "kurl.me";
const TAGLINE: Record<(typeof LOCALES)[number], string> = {
  ko: "다른 서버와 이어지는 글과 노트",
  en: "Posts & notes on the fediverse",
  ja: "ほかのサーバーとつながる記事とノート",
  vi: "Bài viết, ghi chú liên máy chủ",
  hi: "फ़ेडिवर्स पर पोस्ट और नोट",
};
const CALLS_IT_A_BLOG = /블로그|\bblog\b|ブログ|ब्लॉग/i;

type Catalog = { [key: string]: string | Catalog };

function catalog(locale: string): Catalog {
  return JSON.parse(fs.readFileSync(path.join("messages", `${locale}.json`), "utf8"));
}

function entries(node: Catalog, prefix = ""): [string, string][] {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === "string" ? [[`${prefix}${key}`, value] as [string, string]] : entries(value, `${prefix}${key}.`),
  );
}

function filesUnder(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return filesUnder(file);
    return /\.(ts|tsx|css)$/.test(entry.name) ? [file] : [];
  });
}

describe("product names", () => {
  it.each(LOCALES)("%s catalog no longer calls the blog kurl log", (locale) => {
    const stale = entries(catalog(locale))
      .filter(([, value]) => OLD_NAME.test(value))
      .map(([key, value]) => `${key}: ${value}`);
    expect(stale).toEqual([]);
  });

  it("no source file still carries the old blog name", () => {
    const stale = ROOTS.flatMap(filesUnder)
      .filter((file) => file !== SELF)
      .flatMap((file) =>
        fs
          .readFileSync(file, "utf8")
          .split("\n")
          .flatMap((line, index) => (OLD_NAME.test(line) ? [`${file}:${index + 1} ${line.trim()}`] : [])),
      );
    expect(stale).toEqual([]);
  });

  it.each(LOCALES)("%s names the two products side by side as kurl and kurl.me", (locale) => {
    const messages = catalog(locale) as {
      meta: { title: string };
      more: { apps: { blog: string; links: string } };
      settings: { apiKeys: { usageBlog: string; usageLinks: string } };
      publicPost: { linkFullStats: string };
    };
    expect(messages.settings.apiKeys.usageBlog).toBe("kurl");
    expect(messages.settings.apiKeys.usageLinks).toBe(LINKS_NAME);
    expect(messages.more.apps.links).toContain(LINKS_NAME);
    expect(messages.more.apps.blog).not.toContain(LINKS_NAME);
    expect(messages.more.apps.blog).toContain("kurl");
    expect(messages.publicPost.linkFullStats).toContain(LINKS_NAME);
    expect(messages.meta.title.startsWith(`${LINKS_NAME} · `)).toBe(true);
  });

  it.each(LOCALES)("%s introduces kurl by the same line as the store, and its search description no longer calls it a blog", (locale) => {
    const { publicFeed } = catalog(locale) as { publicFeed: { tagline: string; metaDescription: string } };
    expect(publicFeed.tagline).toBe(TAGLINE[locale]);
    expect(publicFeed.metaDescription).not.toMatch(CALLS_IT_A_BLOG);
    expect(publicFeed.metaDescription).toMatch(/Mastodon|마스토돈/);
  });

  it("the link tool's tab titles end in kurl.me", () => {
    expect(LINKS_TITLE_TEMPLATE).toBe(`%s · ${LINKS_NAME}`);
  });
});
