import { describe, expect, it } from "vitest";
import { SHOWCASE_PROFILES, sampleDestination } from "./landing-showcase-fixtures";

const NEUTRAL_HOSTS = new Set(["example.com", "github.com", "instagram.com", "medium.com", "linkedin.com", "open.spotify.com"]);

describe("showcase sample links", () => {
  const links = SHOWCASE_PROFILES.flatMap((p) => p.entries.filter((e) => e.shortUrl).map((e) => ({ handle: p.username, url: e.shortUrl! })));

  it("has sample links to check", () => {
    expect(links.length).toBeGreaterThan(5);
  });

  it.each(links)("$handle → $url goes somewhere that exists, not to a made-up short code", ({ url }) => {
    if (url.startsWith("mailto:")) {
      expect(url).toMatch(/@example\.com$/);
      return;
    }
    const parsed = new URL(url);
    expect(NEUTRAL_HOSTS.has(parsed.hostname)).toBe(true);
    expect(parsed.pathname).toBe("/");
  });

  it("sample contact cards use reserved example addresses", () => {
    const cards = SHOWCASE_PROFILES.flatMap((p) => p.entries)
      .filter((e) => e.kind === "CONTACT_CARD" && typeof e.content === "string")
      .map((e) => JSON.parse(e.content as string) as { email?: string | null; website?: string | null });
    for (const card of cards) {
      if (card.email) expect(card.email).toMatch(/@example\.com$/);
      if (card.website) expect(new URL(card.website).hostname).toBe("example.com");
    }
  });
});

describe("sampleDestination", () => {
  it("keeps only the service's front page", () => {
    expect(sampleDestination("https://github.com/haruka")).toBe("https://github.com/");
  });

  it("falls back to the reserved example site", () => {
    expect(sampleDestination(undefined)).toBe("https://example.com/");
    expect(sampleDestination("not a url")).toBe("https://example.com/");
  });
});
