import type { DestinationSummary, MyLinksPage, MyLink } from "@/types";
import { buildDemoLinkStats } from "@/lib/demo-data";
import { mockApproveAllFollowRequests } from "@/modules/notifications/api/follow-requests";
import { MOCK_VIEWER_AUTHOR } from "@/modules/blog/api/_mocks";
/**
 * Links-product mock layer (NEXT_PUBLIC_USE_MOCKS=1). The blog product mocks at its own API functions
 * (modules/blog/api/_mocks.ts) and short-circuits before `request()`; the links product calls
 * `request()` directly, so this resolver answers known links GET endpoints with valid (often empty)
 * data — enough for the links app screens to render their real state instead of an "Internal Server
 * Error" data-error (which blocked them from the all-screens lived-render suite).
 *
 * Scope: the read endpoints the main app screens load (dashboard · campaigns · ctas · stats · settings).
 * Returns `undefined` for anything not mocked → the caller falls through to the real fetch. Add a case
 * here as more links screens get covered. Mostly GET; the one mutation is the publish-time shorten.
 */
let mockShortenSeq = 7000;
let mockFavoriteCodes = ["saved-74", "spr1ng", "d0cs"];
type MockSplash = { enabled: boolean; message: string | null; seconds: number; ctaId: number | null };
const MOCK_SPLASH_OFF: MockSplash = { enabled: false, message: null, seconds: 3, ctaId: null };
const mockVisitOptions = new Map<string, { openInBrowser: boolean; splash: MockSplash; opensAt: string | null }>();

type MockLinkSettings = {
  passwordProtected: boolean;
  maxViews: number | null;
  expiresAt: string | null;
  expiredMessage: string | null;
  destinations: DestinationSummary[];
  blockedCountries: string;
};
const mockLinkSettings = new Map<string, MockLinkSettings>();
let mockDestinationSeq = 0;

function mockSettingsOf(code: string): MockLinkSettings {
  let settings = mockLinkSettings.get(code);
  if (!settings) {
    settings = {
      passwordProtected: false,
      maxViews: null,
      expiresAt: null,
      expiredMessage: null,
      destinations: [],
      blockedCountries: "",
    };
    mockLinkSettings.set(code, settings);
  }
  return settings;
}

const MOCK_UPLOADED_AVATAR = "https://i.pravatar.cc/120?img=32";

let mockMyProfile = {
  username: MOCK_VIEWER_AUTHOR.username,
  bio: MOCK_VIEWER_AUTHOR.bio as string | null,
  theme: null,
  publicUrl: null,
  avatarUrl: MOCK_VIEWER_AUTHOR.avatarUrl as string | null,
  bannerUrl: null,
  socials: [],
  hideFollowerCount: false,
  displayName: "Dohyun Kim" as string | null,
  locked: true,
};

export function mockLinksResponse(path: string, method: string, body?: unknown): unknown | undefined {
  const verb = (method || "GET").toUpperCase();
  const p = path.split("?")[0].replace(/\/+$/, "");

  if (p === "/api/v1/users/me/profile") {
    if (verb === "PUT") {
      const patch = (body ?? {}) as {
        displayName?: string;
        hideFollowerCount?: boolean;
        bio?: string;
        locked?: boolean;
      };
      if (patch.locked === false && mockMyProfile.locked) mockApproveAllFollowRequests();
      mockMyProfile = {
        ...mockMyProfile,
        ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
        ...(patch.hideFollowerCount !== undefined ? { hideFollowerCount: patch.hideFollowerCount } : {}),
        ...(patch.displayName !== undefined ? { displayName: patch.displayName.trim() || null } : {}),
        ...(patch.locked !== undefined ? { locked: patch.locked } : {}),
      };
    }
    return mockMyProfile;
  }

  if (verb === "POST" && p === "/api/v1/users/me/avatar/presigned-url") {
    return {
      uploadUrl: "",
      publicUrl: MOCK_UPLOADED_AVATAR,
      key: "mock-avatar",
      contentType: "image/jpeg",
      maxBytes: 5 * 1024 * 1024,
      expiresIn: 300,
    };
  }
  if (p === "/api/v1/users/me/avatar") {
    if (verb === "PUT") {
      mockMyProfile = { ...mockMyProfile, avatarUrl: MOCK_UPLOADED_AVATAR };
      return { avatarUrl: MOCK_UPLOADED_AVATAR };
    }
    if (verb === "DELETE") {
      mockMyProfile = { ...mockMyProfile, avatarUrl: null };
      return null;
    }
  }

  // Shorten — the blog publish flow auto-shortens in-post links. Return a valid kurl short link so
  // the rewrite recognizes it (kurlShortCode) and the flow is exercisable without a backend.
  if (verb === "POST" && p === "/api/v1/links") {
    const host = process.env.NEXT_PUBLIC_KURL_HOST ?? "kurl.me";
    const code = (++mockShortenSeq).toString(36).padStart(4, "0");
    const created = (body ?? {}) as { password?: string; expiresAt?: string };
    const password = created.password;
    const settings = mockSettingsOf(code);
    settings.passwordProtected = Boolean(password?.trim());
    settings.expiresAt = created.expiresAt ?? null;
    return {
      shortCode: code,
      shortUrl: `https://${host}/${code}`,
      claimToken: null,
      passwordProtected: Boolean(password?.trim()),
    };
  }

  if (p.startsWith("/api/v1/links/me/favorites") && verb !== "GET") {
    if (p.endsWith("/order") && verb === "PUT") {
      const order = (body as { shortCodes?: string[] } | undefined)?.shortCodes;
      if (order) mockFavoriteCodes = [...order];
    } else {
      const code = decodeURIComponent(p.split("/").at(-1)!);
      if (verb === "PUT" && !mockFavoriteCodes.includes(code)) mockFavoriteCodes.push(code);
      if (verb === "DELETE") mockFavoriteCodes = mockFavoriteCodes.filter((item) => item !== code);
    }
    return null;
  }
  if (verb === "GET" && ["/api/v1/links/me/favorites", "/api/v1/links/me/by-codes", "/api/v1/links/me/overview"].includes(p)) {
    const page = mockLinksResponse("/api/v1/links/me?size=100", "GET") as MyLinksPage;
    if (p.endsWith("/overview")) return {
      humanClicks: page.items.reduce((sum, item) => sum + (item.humanClickCount ?? 0), 0),
      totalLinks: page.items.length, totalClicks: page.items.reduce((sum, item) => sum + item.clickCount, 0),
      clicks7d: page.items.reduce((sum, item) => sum + item.clicksLast7d.reduce((a, b) => a + b, 0), 0),
      previousClicks7d: 1020, peak: { dayOfWeek: 4, hour: 21, clicks: 96 },
      clicksToday: 0, zeroClickLinks: page.items.filter((item) => !(item.humanClickCount ?? item.clickCount)).length,
      expiringLinks: 0, timezone: "Asia/Seoul", updatedAt: new Date().toISOString(), dailyClicks: [],
      topLinks: [...page.items].sort((a, b) => (b.humanClickCount ?? 0) - (a.humanClickCount ?? 0)).slice(0, 5),
      weekTopLinks: [...page.items].map((item) => ({ item, week: item.clicksLast7d.reduce((a, b) => a + b, 0) })).filter((row) => row.week > 0).sort((a, b) => b.week - a.week).slice(0, 5).map((row) => row.item),
    };
    const codes = p.endsWith("/by-codes") ? new URLSearchParams(path.split("?")[1]).get("codes")?.split(",") ?? [] : mockFavoriteCodes;
    return { items: codes.flatMap((code) => page.items.filter((item) => item.shortCode === code)), hasMore: false, nextCursor: null };
  }
  const visitMatch = /^\/api\/v1\/links\/([^/]+)\/visit-options$/.exec(p);
  if (verb === "PATCH" && visitMatch) {
    const code = visitMatch[1];
    const current = mockVisitOptions.get(code) ?? { openInBrowser: false, splash: MOCK_SPLASH_OFF, opensAt: null };
    const patch = (body ?? {}) as { openInBrowser?: boolean; splash?: MockSplash; opensAt?: string; clearOpensAt?: boolean };
    const next = {
      openInBrowser: patch.openInBrowser ?? current.openInBrowser,
      splash: patch.splash ? { ...MOCK_SPLASH_OFF, ...patch.splash } : current.splash,
      opensAt: patch.clearOpensAt ? null : patch.opensAt ?? current.opensAt,
    };
    mockVisitOptions.set(code, next);
    return { shortCode: code, ...next };
  }
  const settingsMatch = /^\/api\/v1\/links\/([^/]+)\/(protection|destinations|blocked-countries)(?:\/(\d+))?$/.exec(p);
  if (settingsMatch) {
    const [, code, kind, id] = settingsMatch;
    const settings = mockSettingsOf(code);
    if (kind === "protection" && verb === "PATCH") {
      const patch = (body ?? {}) as { password?: string | null; maxViews?: number | null };
      if (patch.password != null) settings.passwordProtected = patch.password.length > 0;
      if (patch.maxViews !== undefined) settings.maxViews = patch.maxViews;
      return { shortCode: code, passwordProtected: settings.passwordProtected, maxViews: settings.maxViews, viewCount: 0 };
    }
    if (kind === "blocked-countries") {
      if (verb === "PUT") settings.blockedCountries = (body as { codes?: string } | undefined)?.codes ?? "";
      if (verb === "GET" || verb === "PUT") return { codes: settings.blockedCountries };
    }
    if (kind === "destinations") {
      if (verb === "GET" && !id) return settings.destinations;
      if (verb === "POST" && !id) {
        const added: DestinationSummary = {
          label: null,
          countryCode: null,
          deviceClass: null,
          os: null,
          ...(body as { url: string; weight: number }),
          id: ++mockDestinationSeq,
          enabled: true,
          createdAt: new Date().toISOString(),
        };
        settings.destinations = [...settings.destinations, added];
        return added;
      }
      const index = settings.destinations.findIndex((d) => d.id === Number(id));
      if (index >= 0 && verb === "PATCH") {
        const next = { ...settings.destinations[index], ...(body as Partial<DestinationSummary>) };
        settings.destinations = settings.destinations.map((d, i) => (i === index ? next : d));
        return next;
      }
      if (index >= 0 && verb === "DELETE") {
        settings.destinations = settings.destinations.filter((_, i) => i !== index);
        return null;
      }
    }
  }
  const editMatch = /^\/api\/v1\/links\/([^/]+)$/.exec(p);
  if (verb === "PATCH" && editMatch && editMatch[1] !== "me") {
    const code = editMatch[1];
    const settings = mockSettingsOf(code);
    const patch = (body ?? {}) as { clearExpiresAt?: boolean; expiresAt?: string | null; expiredMessage?: string };
    if (patch.clearExpiresAt) settings.expiresAt = null;
    else if (patch.expiresAt) settings.expiresAt = patch.expiresAt;
    if (patch.expiredMessage !== undefined) settings.expiredMessage = patch.expiredMessage || null;
    return {
      shortCode: code,
      shortUrl: `https://${process.env.NEXT_PUBLIC_KURL_HOST ?? "kurl.me"}/${code}`,
      originalUrl: "https://blog.example.com/2026/08/spring-sale-landing",
      createdAt: "2026-08-01T09:00:00Z",
      expiresAt: settings.expiresAt,
      clickCount: 0,
      tags: [],
      clicksLast7d: [0, 0, 0, 0, 0, 0, 0],
    };
  }
  if (verb !== "GET") return undefined;

  switch (p) {
    // Dashboard — the viewer's links (paged) + their tags. 빈 배열이면 온보딩만 보여
    // 목록·정렬·행 레이아웃 QA 가 불가능하다 — 길이·클릭수·태그가 갈리는 표본을 준다.
    case "/api/v1/links/me": {
      const qs = new URLSearchParams(path.split("?")[1]);
      const term = qs.get("q")?.toLowerCase();
      let rows = mockLibraryRows().filter((item) => !term || `${item.note} ${item.shortCode} ${item.originalUrl}`.toLowerCase().includes(term));
      if (qs.get("sort") === "humanClickCount") rows.sort((a, b) => ((a.humanClickCount ?? a.clickCount) - (b.humanClickCount ?? b.clickCount)) * (qs.get("dir") === "asc" ? 1 : -1));
      const start = Number(qs.get("after") ?? 0);
      const size = Number(qs.get("size") ?? 50);
      return { items: rows.slice(start, start + size), hasMore: start + size < rows.length, nextCursor: start + size < rows.length ? String(start + size) : null };
    }
    case "/api/v1/tags":
      return [
        { id: 1, name: "promo", color: null, linkCount: 2, createdAt: "2026-05-11T11:00:00Z" },
        { id: 2, name: "instagram", color: null, linkCount: 1, createdAt: "2026-06-01T11:00:00Z" },
        { id: 3, name: "offline", color: null, linkCount: 1, createdAt: "2026-07-01T11:00:00Z" },
      ];
    // Campaigns / CTAs / QR campaigns lists.
    case "/api/v1/campaigns":
      return [];
    case "/api/v1/ctas":
      return [];
    // Owner profile visit stats (방문자/readers + /u/<user>/stats) — a populated ProfileStats so the
    // dashboard renders its full chart breakdown (the page errored without this, blocking dark-mode QA).
    case "/api/v1/users/me/profile/stats":
      return mockProfileStats();
    default:
      break;
  }
  // per-link 통계·상세 — 통계 페이지(모프·보호 섹션 포함)를 목 모드에서 QA 가능하게.
  // 데모 페이지와 같은 합성 통계를 그대로 쓴다(화면 계약 일치).
  const eventsMatch = /^\/api\/v1\/links\/[^/]+\/events$/.exec(p);
  if (eventsMatch) return mockLinkEvents(new URLSearchParams(path.split("?")[1] ?? "").get("cursor"));
  const linkMatch = /^\/api\/v1\/links\/([^/]+)\/(stats|detail)$/.exec(p);
  if (linkMatch) {
    const [, code, kind] = linkMatch;
    if (kind === "stats") return { ...buildDemoLinkStats(), shortCode: code, rawRetentionDays: 90, rawSince: "2026-07-24T00:00:00Z" };
    return {
      shortCode: code,
      originalUrl: "https://blog.example.com/2026/08/spring-sale-landing",
      expiresAt: mockLinkSettings.get(code)?.expiresAt ?? null,
      ogTitle: null,
      ogDescription: null,
      ogImage: null,
      ogTitleOverride: null,
      ogDescriptionOverride: null,
      ogImageOverride: null,
      passwordProtected: mockLinkSettings.get(code)?.passwordProtected ?? false,
      maxViews: mockLinkSettings.get(code)?.maxViews ?? null,
      viewCount: 1284,
      statsPublic: false,
      tags: ["promo"],
      note: null,
      expiredMessage: mockLinkSettings.get(code)?.expiredMessage ?? null,
      openInBrowser: mockVisitOptions.get(code)?.openInBrowser ?? false,
      splash: mockVisitOptions.get(code)?.splash ?? MOCK_SPLASH_OFF,
      opensAt: mockVisitOptions.get(code)?.opensAt ?? null,
    };
  }
  return undefined;
}

const MOCK_EVENT_PLACES = [["Seoul", "KR", "instagram.com"], ["Tokyo", "JP", "x.com"], ["Busan", "KR", null], ["Osaka", "JP", "google.com"]] as const;

function mockLinkEvents(cursor: string | null): unknown {
  const start = cursor === "page-2" ? 50 : 0;
  const count = cursor === "page-2" ? 12 : 50;
  const items = Array.from({ length: count }, (_, idx) => {
    const i = start + idx;
    const [city, country, referrerHost] = MOCK_EVENT_PLACES[i % MOCK_EVENT_PLACES.length];
    const bot = i % 9 === 4;
    return {
      clickedAt: new Date(Date.UTC(2026, 9, 21, 23, 50) - i * 7 * 60_000).toISOString(),
      country,
      region: null,
      city,
      device: bot ? null : i % 3 === 0 ? "desktop" : "mobile",
      os: bot ? null : i % 3 === 0 ? "macOS" : "iOS",
      browser: bot ? null : i % 3 === 0 ? "Chrome" : "Safari",
      referrer: null,
      referrerHost,
      channel: referrerHost ? "social" : "direct",
      language: country === "KR" ? "ko" : "ja",
      bot,
      botName: bot ? "Slackbot" : null,
      ipMasked: null,
    };
  });
  return { items, nextCursor: cursor === "page-2" ? null : "page-2" };
}

function mockProfileStats(): unknown {
  const days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
  const base = new Date();
  const dailyVisits = Array.from({ length: 30 }, (_, idx) => {
    const i = 29 - idx;
    const d = new Date(base.getTime() - i * 86_400_000);
    return { date: d.toISOString().slice(0, 10), count: Math.round(60 + 50 * Math.abs(Math.sin(i * 0.7))) };
  });
  const hourVisits = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    count: Math.round(20 + 80 * Math.abs(Math.sin((h - 3) * 0.4))),
  }));
  const heatmap: { dayOfWeek: string; hour: number; count: number }[] = [];
  for (const day of days) {
    const weekend = day === "SATURDAY" || day === "SUNDAY" ? 0.5 : 1;
    for (let h = 0; h < 24; h++) {
      const c = Math.round(Math.max(0, 28 * Math.sin(h * 0.42) * weekend));
      if (c > 0) heatmap.push({ dayOfWeek: day, hour: h, count: c });
    }
  }
  return {
    timezone: "Asia/Seoul",
    totalVisits: 3120,
    humanVisits: 2840,
    botVisits: 280,
    uniqueVisits: 1990,
    firstVisitAt: "2026-05-01T08:12:00Z",
    lastVisitAt: "2026-06-04T21:40:00Z",
    peakHour: 21,
    dailyVisits,
    hourVisits,
    heatmap,
    countryVisits: [
      { country: "KR", count: 1840 },
      { country: "JP", count: 610 },
      { country: "US", count: 240 },
      { country: "DE", count: 90 },
      { country: "GB", count: 60 },
    ],
    deviceVisits: [
      { device: "mobile", count: 1720 },
      { device: "desktop", count: 980 },
      { device: "tablet", count: 140 },
    ],
    browserVisits: [
      { browser: "Chrome", count: 1610 },
      { browser: "Safari", count: 920 },
      { browser: "Edge", count: 210 },
      { browser: "Firefox", count: 100 },
    ],
    referrerHostVisits: [
      { host: "", count: 1230 },
      { host: "google.com", count: 880 },
      { host: "x.com", count: 420 },
      { host: "naver.com", count: 310 },
    ],
    sourceChannelVisits: [
      { source: "organic", count: 1200 },
      { source: "direct", count: 880 },
      { source: "social", count: 760 },
    ],
    utmCampaignVisits: [
      { campaign: "launch", count: 180 },
      { campaign: "newsletter", count: 90 },
    ],
    utmSourceVisits: [
      { source: "twitter", count: 160 },
      { source: "instagram", count: 110 },
    ],
  };
}

function mockLibraryRows(): MyLink[] {
  const base = [
          {
            shortCode: "spr1ng",
            shortUrl: "https://kurl.me/spr1ng",
            originalUrl: "https://blog.example.com/2026/08/spring-sale-landing?utm_source=instagram&utm_campaign=aug",
            createdAt: "2026-08-01T09:00:00Z",
            expiresAt: null,
            clickCount: 1284,
            tags: ["promo", "instagram"],
            clicksLast7d: [102, 130, 121, 168, 190, 240, 333],
          },
          {
            shortCode: "d0cs",
            shortUrl: "https://kurl.me/d0cs",
            originalUrl: "https://docs.example.com/handbook",
            createdAt: "2026-07-21T05:30:00Z",
            expiresAt: null,
            clickCount: 342,
            tags: [],
            clicksLast7d: [30, 41, 22, 51, 44, 63, 48],
          },
          {
            shortCode: "ev3nt",
            shortUrl: "https://kurl.me/ev3nt",
            originalUrl: "https://event.example.com/summer-meetup/2026/register",
            createdAt: "2026-08-10T12:00:00Z",
            expiresAt: "2026-08-30T15:00:00Z",
            clickCount: 58,
            tags: ["offline"],
            clicksLast7d: [0, 2, 6, 9, 14, 12, 15],
          },
          {
            shortCode: "r3sume",
            shortUrl: "https://kurl.me/r3sume",
            originalUrl: "https://drive.example.com/file/d/1a2b3c4d5e6f7g8h9i0j/view",
            createdAt: "2026-06-02T01:00:00Z",
            expiresAt: null,
            clickCount: 7,
            tags: [],
            clicksLast7d: [1, 0, 2, 0, 1, 3, 0],
          },
          {
            shortCode: "sh0p",
            shortUrl: "https://kurl.me/sh0p",
            originalUrl: "https://shop.example.com",
            createdAt: "2026-05-11T11:00:00Z",
            expiresAt: null,
            clickCount: 0,
            tags: ["promo"],
            clicksLast7d: [0, 0, 0, 0, 0, 0, 0],
          },
        ];
  return base.map((item, index) => ({ ...item, humanClickCount: item.clickCount, clickCount: Math.round(item.clickCount * 1.1), note: ["Summer campaign", "Team handbook", "Community event", "Portfolio", "Online shop"][index], timezone: "Asia/Seoul" })).concat(
    Array.from({ length: 80 }, (_, index) => ({ shortCode: `saved-${index}`, shortUrl: `https://kurl.me/saved-${index}`, originalUrl: `https://example.com/project/${index}`, note: index === 74 ? "Launch brief" : `Project ${index + 1}`, createdAt: "2026-04-01T00:00:00Z", expiresAt: null, clickCount: index * 3, humanClickCount: index * 2, clicksLast7d: index === 0 ? [0, 0, 0, 0, 0, 0, 0] : [0, 0, 1, 0, 1, 0, 0], tags: [], timezone: "Asia/Seoul" }))
  );
}
