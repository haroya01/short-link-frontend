/**
 * Mock data layer for the public blog feed — lets the feed home render in its final form without a
 * backend. Gated by `NEXT_PUBLIC_USE_MOCKS=1`; when off, the real `fetchPublic`/`request` calls run
 * unchanged. Lives under `modules/` (the i18n-literal guard only scans app/components/hooks/lib), so
 * the Korean fixture copy here is fine.
 *
 * Covers everything the `?sort=recent` feed home and its reachable states (trending, search, tag,
 * following) consume: feed pages, popular tags, suggested authors. Posts deliberately mix
 * cover-image and image-less (monochrome fallback) cards, and span product / dev / daily-life tags.
 */
import type {
  PublicAuthor,
  PublicFeedItem,
  PublicFeedView,
  PublicPostBlock,
  PublicPostDetail,
  PublicPostList,
  PublicPostListItem,
  PublicSeriesCard,
  PublicSeriesDetail,
  PublicSeriesList,
  PublicSeriesListItem,
  PublicSeriesItem,
  SeriesItemLink,
  SeriesNoteSummary,
  SuggestedAuthor,
  TagCount,
} from "@/modules/blog/api/public-posts";
import type { FollowingFeedView, FollowingSeriesNote } from "@/modules/blog/api/follows";
import type { HighlightReplyView, HighlightView } from "@/modules/blog/api/highlights";
import type { NoteSeriesNav } from "@/modules/notes/api/notes";
import type { UnlockResult } from "@/modules/blog/api/public-posts";
import type { LockReason, PostAudience } from "@/modules/blog/lib/post-audience";

export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "1";

const img = (seed: string) => `https://picsum.photos/seed/${seed}/800/500`;
const avatar = (n: number) => `https://i.pravatar.cc/120?img=${n}`;

const AUTHORS: Record<string, PublicAuthor> = {
  dohyun: { id: 1, username: "dohyun", bio: "백엔드 개발자 · 사이드 프로젝트 중독", avatarUrl: avatar(12) },
  minji: { id: 2, username: "minji", displayName: "민지", bio: "1인 메이커 · 그로스", avatarUrl: avatar(45) },
  haruka: { id: 3, username: "haruka", bio: "플랫폼 엔지니어", avatarUrl: null },
  kazuki: { id: 4, username: "kazuki", bio: "여행하며 코드 짜는 사람", avatarUrl: avatar(33) },
  sora: { id: 5, username: "sora", bio: "프로덕트 디자이너", avatarUrl: null },
  yuna: { id: 15, username: "yuna", bio: "짧게 자주 쓰는 사람", avatarUrl: avatar(20) },
  rin: { id: 16, username: "rin", bio: "밤에만 쓰는 사람", avatarUrl: null },
  hana: { id: 17, username: "hana", bio: "가까운 사람들에게 쓰는 글", avatarUrl: null },
};

export const MOCK_VIEWER_AUTHOR = AUTHORS.dohyun;

// rin blocked the mock reader: whatever rin wrote is left out of any request that carries the token.
export const MOCK_BLOCKS_VIEWER: ReadonlySet<string> = new Set(["rin"]);

type Seed = {
  slug: string;
  title: string;
  excerpt: string;
  author: keyof typeof AUTHORS;
  tags: string[];
  cover?: string;
  /** A cover filled in from the body's first image — the share card's, never the feed thumbnail. */
  autoCover?: string;
  views: number;
  likes: number;
  day: number; // 2026-05-DD
  series?: PublicFeedItem["series"];
};

// Newest first. The lead (with a cover) becomes the featured card; image-less posts render the
// monochrome fallback cover in the grid.
const SEEDS: Seed[] = [
  { slug: "nextjs-14-app-router-blog", title: "Next.js 14 App Router로 블로그를 다시 만든 이유", excerpt: "RSC와 서버 액션으로 피드·검색·작성 흐름을 다시 짠 과정과 트레이드오프.", author: "dohyun", tags: ["개발", "nextjs"], cover: img("kurl-next"), views: 1840, likes: 62, day: 30 },
  { slug: "pricing-experiment-free-to-pro", title: "1인 개발자의 가격 정책 실험: 무료에서 Pro까지", excerpt: "전환율을 보며 무료 한도와 Pro 경계를 네 번 바꾼 기록.", author: "minji", tags: ["상품", "그로스"], cover: img("kurl-pricing"), views: 2210, likes: 88, day: 29 },
  { slug: "hexagonal-too-much", title: "헥사고날 아키텍처, 작은 서비스에 과했을까", excerpt: "포트·어댑터로 갈라놓고 6개월 뒤 다시 본 솔직한 회고.", author: "haruka", tags: ["개발", "아키텍처"], views: 1530, likes: 41, day: 28 },
  { slug: "kyoto-workation", title: "교토에서 한 달 살기: 워케이션 회고", excerpt: "낮엔 카페에서 코드, 밤엔 산책. 생산성과 외로움 사이의 균형.", author: "kazuki", tags: ["일상", "여행"], cover: img("kurl-kyoto"), views: 990, likes: 57, day: 27 },
  { slug: "design-tokens-to-tailwind", title: "디자인 시스템 토큰을 Tailwind로 옮기며", excerpt: "Figma 변수 → CSS 변수 → Tailwind theme. 손실 없이 잇는 법.", author: "sora", tags: ["디자인", "개발"], views: 760, likes: 33, day: 26 },
  { slug: "spring-tx-propagation", title: "Spring Boot 트랜잭션 전파, 다시 정리", excerpt: "REQUIRES_NEW가 만든 버그를 추적하며 전파 옵션을 처음부터 다시.", author: "dohyun", tags: ["개발", "spring"], views: 1320, likes: 39, day: 25 },
  { slug: "killed-side-project", title: "사이드 프로젝트를 6개월 만에 접은 이야기", excerpt: "지표·동기·기회비용. 접는 결정을 데이터로 내린 과정.", author: "minji", tags: ["회고", "상품"], cover: img("kurl-killed"), views: 3050, likes: 121, day: 24 },
  { slug: "typescript-generics-hard", title: "타입스크립트 제네릭이 어려운 진짜 이유", excerpt: "추론이 무너지는 지점들을 예제로 짚어본다.", author: "haruka", tags: ["개발", "typescript"], autoCover: img("kurl-generics"), views: 1410, likes: 47, day: 23 },
  { slug: "weekend-hiking-burnout", title: "주말 등산 기록, 그리고 번아웃", excerpt: "정상에서 깨달은 것: 쉬는 것도 일정이다.", author: "kazuki", tags: ["일상"], views: 540, likes: 29, day: 22 },
  { slug: "posthog-funnel", title: "PostHog로 퍼널 분석 붙이기", excerpt: "가입 → 첫 링크 → 공유. 이탈 지점을 숫자로 본 뒤 바뀐 것.", author: "sora", tags: ["상품", "분석"], cover: img("kurl-posthog"), views: 1180, likes: 36, day: 21 },
  { slug: "naming-things", title: "리팩터링: 이름 짓기에 하루를 쓰는 이유", excerpt: "좋은 이름은 주석을 지운다. 실제 PR로 본 before/after.", author: "dohyun", tags: ["개발", "리팩터링"], views: 870, likes: 44, day: 20, series: { slug: "nextjs-deep-dive", title: "Next.js 깊게 파기", postCount: 4 } },
  { slug: "coffee-routine", title: "커피 한 잔의 루틴, 생산성에 대하여", excerpt: "의식을 만들면 시작이 쉬워진다. 6개월의 작은 실험.", author: "minji", tags: ["일상"], views: 620, likes: 25, day: 19 },
];

function toItem(s: Seed, i: number): PublicFeedItem {
  return {
    id: i + 1,
    author: AUTHORS[s.author],
    slug: s.slug,
    title: s.title,
    excerpt: s.excerpt,
    ogImageUrl: s.cover ?? s.autoCover ?? null,
    thumbnailUrl: s.cover ?? null,
    languageTag: "ko",
    tags: s.tags,
    publishedAt: `2026-05-${String(s.day).padStart(2, "0")}T09:00:00Z`,
    viewCount: s.views,
    likeCount: s.likes,
    series: s.series ?? null,
  };
}

const ALL_ITEMS = SEEDS.map(toItem);

/** Exposed for the saved/liked (서재) mocks, which reuse these as the viewer's liked/bookmarked posts. */
export const MOCK_ALL_ITEMS = ALL_ITEMS;

/** Off the public feeds: reached through 구독함's last page and the 리팩터링 일지 series. */
const FIRST_COMMIT: PublicFeedItem = {
  ...toItem(
    {
      slug: "first-commit-retro",
      title: "첫 커밋 회고: 아무도 안 쓸 줄 알았던 링크",
      excerpt: "처음 만든 단축 링크가 아직 살아 있다는 걸 알고 쓴 짧은 회고.",
      author: "dohyun",
      tags: ["회고"],
      views: 310,
      likes: 12,
      day: 12,
    },
    SEEDS.length,
  ),
  followReason: { kind: "AUTHOR", tag: null },
};

const RIN_POST: PublicFeedItem = toItem(
  {
    slug: "quiet-hours",
    title: "밤 열한 시의 작업 노트",
    excerpt: "모두 잠든 뒤에야 손에 잡히는 일들에 대해.",
    author: "rin",
    tags: ["일상"],
    views: 120,
    likes: 4,
    day: 18,
  },
  SEEDS.length + 1,
);

const READABLE_ITEMS = [...ALL_ITEMS, FIRST_COMMIT, RIN_POST];

export const MOCK_LONG_THREAD_POST_ID = READABLE_ITEMS.findIndex((i) => i.slug === "weekend-hiking-burnout") + 1;

const HIGHLIGHTED_SLUG = "posthog-funnel";

const SEEDED_HIGHLIGHTS: HighlightView[] = [
  {
    id: 4001,
    author: AUTHORS.minji,
    blockOrder: 9,
    endBlockOrder: 9,
    startOffset: 0,
    endOffset: 19,
    quote: "도입 전후를 같은 부하로 비교했다.",
    note: "같은 부하로 비교한 게 핵심이에요.",
    replyCount: 0,
    createdAt: "2026-05-22T09:00:00Z",
  },
  {
    id: 4002,
    author: AUTHORS.rin,
    blockOrder: 14,
    endBlockOrder: 14,
    startOffset: 0,
    endOffset: 25,
    quote: "요약하면, 작은 서비스일수록 단순함이 이긴다.",
    note: "밤에 읽어도 맞는 말.",
    replyCount: 0,
    createdAt: "2026-05-22T10:00:00Z",
  },
];

const SEEDED_REPLIES: Record<number, HighlightReplyView[]> = {
  4001: [
    { id: 6001, author: AUTHORS.haruka, body: "저도 이 기준으로 봐요.", createdAt: "2026-05-22T11:00:00Z", likeCount: 2, liked: false },
    { id: 6002, author: AUTHORS.rin, body: "부하 조건을 더 적어 주면 좋겠어요.", createdAt: "2026-05-22T12:00:00Z", likeCount: 0, liked: false },
  ],
};

const visibleTo = (viewer: boolean) => (author: PublicAuthor | null) =>
  !viewer || !MOCK_BLOCKS_VIEWER.has(author?.username ?? "");

export function mockSeededReply(id: number): HighlightReplyView | undefined {
  return Object.values(SEEDED_REPLIES).flat().find((reply) => reply.id === id);
}

export function mockSeededReplies(highlightId: number, viewer: boolean): HighlightReplyView[] {
  return (SEEDED_REPLIES[highlightId] ?? []).filter((reply) => visibleTo(viewer)(reply.author));
}

export function mockSeededHighlights(postId: number, viewer: boolean): HighlightView[] {
  if (READABLE_ITEMS[postId - 1]?.slug !== HIGHLIGHTED_SLUG) return [];
  return SEEDED_HIGHLIGHTS.filter((h) => visibleTo(viewer)(h.author)).map((h) => ({
    ...h,
    replyCount: mockSeededReplies(h.id, viewer).length,
  }));
}

/** A single page of the feed. `hasNext` stays false so the one mock page renders cleanly (no
 *  load-more round-trip to a backend that isn't there). */
// kazuki blocked the mock reader, so a signed-in reader's discovery lists leave kazuki out — something
// only the server knows, unlike the reader's own blocks.
const MOCK_HIDDEN_FROM_VIEWER = new Set(["kazuki"]);

function regionFeedItem(): PublicFeedItem {
  const region = PROTECTED_ITEMS.find((p) => p.seed.slug === "region-notes")!.item;
  return { ...region, regionRestricted: true, excerpt: null, ogImageUrl: null, thumbnailUrl: null, tags: [], viewCount: 0, likeCount: 0 };
}

export const MOCK_NAMELESS_TITLE = "이름을 정하지 않은 계정이 올린 글";
const NAMELESS_AUTHOR = { id: 9049, username: null, bio: null, avatarUrl: null, displayName: null } as unknown as PublicAuthor;
const NAMELESS_ITEM: PublicFeedItem = {
  id: 9160,
  author: NAMELESS_AUTHOR,
  slug: "1",
  title: MOCK_NAMELESS_TITLE,
  excerpt: null,
  ogImageUrl: null,
  thumbnailUrl: null,
  languageTag: "ko",
  tags: ["개발"],
  publishedAt: "2026-05-31T09:00:00Z",
  viewCount: 0,
  likeCount: 0,
  series: null,
};

function namelessRows(q?: string, tag?: string): PublicFeedItem[] {
  if (tag && !NAMELESS_ITEM.tags.includes(tag)) return [];
  const needle = q?.toLowerCase();
  if (needle && !NAMELESS_ITEM.title.toLowerCase().includes(needle) && !NAMELESS_ITEM.tags.some((t) => t.toLowerCase().includes(needle))) return [];
  return [NAMELESS_ITEM];
}

function matching(items: PublicFeedItem[], q?: string): PublicFeedItem[] {
  if (!q) return items;
  const needle = q.toLowerCase();
  return items.filter((i) => i.title.toLowerCase().includes(needle) || i.author.username.toLowerCase().includes(needle));
}

export function mockFeedView({
  sort = "recent",
  q,
  tag,
  viewer = false,
}: {
  sort?: "recent" | "trending";
  q?: string;
  tag?: string;
  viewer?: boolean;
} = {}): PublicFeedView {
  let items = viewer ? ALL_ITEMS.filter((i) => !MOCK_HIDDEN_FROM_VIEWER.has(i.author.username)) : [...ALL_ITEMS];
  if (tag) items = items.filter((i) => i.tags.includes(tag));
  if (q) {
    const needle = q.toLowerCase();
    items = items.filter(
      (i) =>
        i.title.toLowerCase().includes(needle) ||
        (i.excerpt ?? "").toLowerCase().includes(needle) ||
        i.tags.some((t) => t.toLowerCase().includes(needle)) ||
        i.author.username.toLowerCase().includes(needle),
    );
  }
  if (!tag) items = [...items, ...matching([regionFeedItem()], q)];
  if (sort === "trending") items = [...items].sort((a, b) => b.viewCount - a.viewCount);
  items = [...namelessRows(q, tag), ...items];
  return { items, page: 0, size: 24, hasNext: false };
}

/** Tags on the mock posts a query matches, ranked by how many of those posts carry them, the query's own
 *  words left out — the shape of GET /public/search/related. */
export function mockRelatedTags(q: string, limit = 8): { tag: string; posts: number; notes: number }[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (q.trim().length < 2) return [];
  const counts = new Map<string, number>();
  for (const item of mockFeedView({ q }).items) {
    for (const tag of item.tags) {
      if (words.includes(tag.toLowerCase())) continue;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([tag, posts]) => ({ tag, posts, notes: 0 }));
}

export const MOCK_POPULAR_TAGS: TagCount[] = [
  { tag: "개발", count: 8 },
  { tag: "상품", count: 3 },
  { tag: "일상", count: 3 },
  { tag: "디자인", count: 2 },
  { tag: "회고", count: 1 },
  { tag: "spring", count: 1 },
  { tag: "nextjs", count: 1 },
  { tag: "typescript", count: 1 },
  { tag: "아키텍처", count: 1 },
  { tag: "여행", count: 1 },
  { tag: "분석", count: 1 },
  { tag: "리팩터링", count: 1 },
];

export const MOCK_SUGGESTED_AUTHORS: SuggestedAuthor[] = [
  { author: AUTHORS.dohyun, postCount: 3 },
  { author: AUTHORS.minji, postCount: 3 },
  { author: AUTHORS.haruka, postCount: 2 },
  { author: AUTHORS.kazuki, postCount: 2 },
  { author: AUTHORS.sora, postCount: 2 },
];

export function mockSuggestedAuthors(limit: number, viewer: boolean): SuggestedAuthor[] {
  const authors = viewer
    ? MOCK_SUGGESTED_AUTHORS.filter(({ author }) => !MOCK_HIDDEN_FROM_VIEWER.has(author.username))
    : MOCK_SUGGESTED_AUTHORS;
  return [{ author: NAMELESS_AUTHOR, postCount: 1 }, ...authors.slice(0, limit)];
}

/**
 * Following feed (the 팔로잉 tab, when signed in) — mirrors the backend union: posts from followed
 * authors (dohyun, minji) OR carrying a followed topic (here "일상", a demo). So the merged feed
 * visibly includes posts from authors you don't follow, surfaced by a topic you do.
 */
const MOCK_FOLLOWED_AUTHORS = ["dohyun", "minji"];
const MOCK_FOLLOWED_TAGS = ["일상"];
export function mockFollowingView(): PublicFeedView {
  const items = ALL_ITEMS.filter(
    (i) =>
      MOCK_FOLLOWED_AUTHORS.includes(i.author.username) ||
      i.tags.some((t) => MOCK_FOLLOWED_TAGS.includes(t)),
  ).map((i) => ({
    // followReason 도 백엔드처럼 채워, "왜 떴는지" 배지가 데모에서도 보이게 — 작가 우선, 아니면 주제.
    ...i,
    followReason: MOCK_FOLLOWED_AUTHORS.includes(i.author.username)
      ? { kind: "AUTHOR" as const, tag: null }
      : { kind: "TOPIC" as const, tag: i.tags.find((t) => MOCK_FOLLOWED_TAGS.includes(t)) ?? null },
  }));
  return { items, page: 0, size: 24, hasNext: false };
}

/** 구독함 in three pages: posts with a series note between them, a page of series notes alone, then
 *  one older post — the shape that must keep infinite loading going. */
export function mockFollowingFeed(page: number): FollowingFeedView {
  const notesOn = (ids: number[]) => ids.map((id) => followingSeriesNote(id));
  if (page === 0) return { ...mockFollowingView(), hasNext: true, seriesNotes: notesOn([40]) };
  if (page === 1) return { items: [], page, size: 24, hasNext: true, seriesNotes: notesOn([41, 42]) };
  return { items: [FIRST_COMMIT], page, size: 24, hasNext: false, seriesNotes: [] };
}

/**
 * Popular posts grouped by tag — the 인기 tab's "주제별 인기" rows. Groups every post by each of its
 * tags, ranks posts within a tag by views, and orders the tag rows by how many posts they hold.
 * Tags with fewer than 2 posts are dropped so a young feed doesn't render near-empty rows.
 */
// ─── Reading surfaces: author home, post detail, series ────────────────────────

function resolveAuthor(username: string): PublicAuthor {
  const base = AUTHORS[username] ?? AUTHORS.dohyun;
  // Demo: every mock author also has a link-in-bio, so the blog→프로필 cross-link shows.
  return { ...base, hasLinkInBio: true };
}

function toListItem(item: PublicFeedItem, idx: number, pinned = false): PublicPostListItem {
  return {
    id: idx + 1,
    slug: item.slug,
    title: item.title,
    excerpt: item.excerpt,
    ogImageUrl: item.ogImageUrl,
    languageTag: item.languageTag,
    tags: item.tags,
    likeCount: item.likeCount,
    publishedAt: item.publishedAt,
    // Demo: the lead post reads as edited a few days after publishing so the "수정 {date}" hint is
    // visible in mock mode; the rest are unedited (null).
    lastEditedAt:
      idx === 0
        ? new Date(new Date(item.publishedAt).getTime() + 3 * 86_400_000).toISOString()
        : null,
    pinned,
  };
}

type ProtectedSeed = Seed & { audience: PostAudience; blockedCountries?: string[]; key?: string };

export const MOCK_POST_PASSWORD = "kurl-open";
export const MOCK_UNLISTED_KEY = "mock-unlisted-key";
const MOCK_COUNTRY_KEY = "kurl:mock-country";

const PROTECTED_SEEDS: ProtectedSeed[] = [
  { slug: "open-letter", title: "모두에게 쓰는 편지", excerpt: "누구나 읽을 수 있는 글이에요.", author: "hana", tags: ["일상"], views: 40, likes: 3, day: 15, audience: "PUBLIC" },
  { slug: "letters-to-followers", title: "팔로워에게만 쓰는 근황", excerpt: "가까운 사람들에게만 털어놓는 이야기.", author: "hana", tags: ["일상"], cover: img("kurl-hana"), views: 30, likes: 5, day: 14, audience: "FOLLOWERS" },
  { slug: "locked-diary", title: "잠가 둔 일기", excerpt: "비밀번호를 아는 사람만 읽는 일기.", author: "hana", tags: ["일기"], views: 12, likes: 1, day: 13, audience: "PASSWORD" },
  { slug: "region-notes", title: "어떤 나라에서는 열리지 않는 글", excerpt: "나라에 따라 본문을 막은 글.", author: "hana", tags: ["여행"], views: 25, likes: 2, day: 12, audience: "PUBLIC", blockedCountries: ["KR"] },
  { slug: "link-only-draft", title: "링크로만 나누는 초안", excerpt: "링크를 받은 사람만 여는 글.", author: "hana", tags: ["초안"], views: 4, likes: 0, day: 11, audience: "UNLISTED", key: MOCK_UNLISTED_KEY },
  { slug: "notes-for-friends", title: "친구들에게 쓰는 메모", excerpt: "팔로워에게만 여는 작가 본인의 글.", author: "dohyun", tags: ["일상"], views: 9, likes: 0, day: 10, audience: "FOLLOWERS", blockedCountries: ["JP", "CN"] },
];

const PROTECTED_ITEMS = PROTECTED_SEEDS.map((seed, i) => ({ seed, item: toItem(seed, 900 + i) }));

function protectedListItem(seed: ProtectedSeed, item: PublicFeedItem, idx: number): PublicPostListItem {
  return {
    ...toListItem(item, idx),
    audience: seed.audience,
    ...(seed.blockedCountries?.length ? { regionRestricted: true } : {}),
  };
}

const mockFollowed = new Set<string>();

export function mockSetFollowing(username: string, following: boolean): void {
  if (following) mockFollowed.add(username);
  else mockFollowed.delete(username);
}

function mockReaderCountry(): string {
  if (typeof window === "undefined") return "US";
  try {
    return window.localStorage.getItem(MOCK_COUNTRY_KEY) ?? "US";
  } catch {
    return "US";
  }
}

const mockGrant = (postId: number) => `mock-grant-${postId}`;
const unlockAttempts = new Map<number, number>();

export type MockAccess = {
  viewer: boolean;
  key?: string | null;
  grant?: string | null;
  render: "server" | "browser";
};

function lockFor(seed: ProtectedSeed, postId: number, access: MockAccess): LockReason | "hidden" | null {
  if (access.viewer && seed.author === MOCK_VIEWER_AUTHOR.username) return null;
  if (seed.audience === "UNLISTED" && access.key !== seed.key) return "hidden";
  if (seed.blockedCountries?.length) {
    if (access.render === "server") return "REGION_CHECK";
    if (seed.blockedCountries.includes(mockReaderCountry())) return "REGION";
  }
  if (seed.audience === "FOLLOWERS" && !(access.viewer && mockFollowed.has(seed.author))) return "FOLLOWERS";
  if (seed.audience === "PASSWORD" && access.grant !== mockGrant(postId)) return "PASSWORD";
  return null;
}

const LOCK_NOTICE: Record<LockReason, string> = {
  FOLLOWERS: "팔로워만 볼 수 있는 글이에요",
  PASSWORD: "비밀번호가 걸린 글이에요",
  REGION: "이 나라에서는 볼 수 없는 글이에요",
  REGION_CHECK: "이 나라에서는 볼 수 없는 글이에요",
};

function lockedListItem(item: PublicPostListItem, reason: LockReason): PublicPostListItem {
  return {
    ...item,
    excerpt: null,
    ogImageUrl: null,
    tags: [],
    likeCount: 0,
    lastEditedAt: null,
    locked: { reason },
  };
}

function protectedDetail(slug: string, access: MockAccess): PublicPostDetail | null | undefined {
  const index = PROTECTED_ITEMS.findIndex((p) => p.seed.slug === slug);
  if (index < 0) return undefined;
  const { seed, item } = PROTECTED_ITEMS[index];
  const post = protectedListItem(seed, item, 900 + index);
  const lock = lockFor(seed, post.id, access);
  if (lock === "hidden") return null;
  const owner = access.viewer && seed.author === MOCK_VIEWER_AUTHOR.username;
  if (owner) {
    const ownerPost = {
      ...post,
      hasPassword: seed.audience === "PASSWORD",
      blockedCountries: seed.blockedCountries ?? [],
      ...(seed.audience === "UNLISTED" ? { unlistedUrl: `/ko/p/${seed.author}/${seed.slug}?k=${seed.key}` } : {}),
    };
    return { author: item.author, post: ownerPost, blocks: sampleBlocks(item), series: null };
  }
  if (lock) {
    return {
      author: item.author,
      post: lockedListItem(post, lock),
      blocks: [{ type: "PARAGRAPH", content: LOCK_NOTICE[lock], blockOrder: 0, cta: null }],
      series: null,
    };
  }
  return { author: item.author, post, blocks: sampleBlocks(item), series: null };
}

export function mockUnlockPost(_username: string, slug: string, password: string): Promise<UnlockResult> {
  const index = PROTECTED_ITEMS.findIndex((p) => p.seed.slug === slug && p.seed.audience === "PASSWORD");
  if (index < 0) return Promise.resolve({ ok: false, reason: "error" });
  const postId = 900 + index + 1;
  if (PROTECTED_ITEMS[index].seed.blockedCountries?.includes(mockReaderCountry())) {
    return Promise.resolve({ ok: false, reason: "region" });
  }
  const attempts = unlockAttempts.get(postId) ?? 0;
  if (attempts >= 3) return Promise.resolve({ ok: false, reason: "attempts", retryAfter: 900 });
  if (password !== MOCK_POST_PASSWORD) {
    unlockAttempts.set(postId, attempts + 1);
    return Promise.resolve({ ok: false, reason: "invalid" });
  }
  unlockAttempts.delete(postId);
  return Promise.resolve({
    ok: true,
    grant: mockGrant(postId),
    expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
  });
}

function protectedPostList(author: PublicAuthor): PublicPostList {
  const posts = PROTECTED_ITEMS.flatMap(({ seed, item }, i) => {
    if (seed.author !== author.username || seed.audience === "UNLISTED") return [];
    const post = protectedListItem(seed, item, 900 + i);
    if (seed.audience === "FOLLOWERS" || seed.audience === "PASSWORD") return [lockedListItem(post, seed.audience)];
    return [post];
  });
  return { author, posts };
}

/** Author home — the author's published posts. Pinned 대표글 lead (mirrors the backend's PINNED_FIRST),
 *  then the rest newest-first. Demo: the two most recent are pinned so the 대표글 section renders. */
export function mockPostList(username: string): PublicPostList {
  const author = resolveAuthor(username);
  if (author.username === "hana") return protectedPostList(author);
  const mine = ALL_ITEMS.filter((i) => i.author.username === author.username);
  const base = mine.length ? mine : ALL_ITEMS.slice(0, 4);
  const posts = base.map((it, i) => toListItem(it, i, i < 2));
  return { author, posts };
}

function importedRows(): Array<[string, string | null]> {
  return [
    ["H2", "**Reactive Streams バックプレッシャーのサポート**"],
    ["QUOTE", "ℹ️ **Note**"],
    ["PARAGRAPH", "**バックプレッシャーとは？**\n消費者が処理可能なデータ量を生産者に要求する仕組みです。"],
    ["PARAGRAPH", "----"],
    ["QUOTE", "[!TIP]\n`@Transactional` は **publisher** に付けます。"],
    ["LIST_BULLET", "- [ ] 依存関係を追加\n- [x] 設定を書く"],
    ["H3", "Reactive環境において `@Transactional` はどう動く？"],
  ];
}

function sampleBlocks(item: PublicFeedItem): PublicPostBlock[] {
  const tag = item.tags[0] ?? "kurl";
  const rows: Array<[string, string | null]> = [
    ["PARAGRAPH", item.excerpt ?? "이 글은 미리보기용 목 데이터예요. 실제 본문은 백엔드 연동 후 채워집니다."],
    ["H2", "배경"],
    // Soft line break inside ONE paragraph (markdown backslash hard break) — the reader must render
    // it as a <br> (tight), NOT show a literal backslash nor split it into two paragraphs.
    ["PARAGRAPH", "소프트 줄바꿈 첫 줄.\\\n같은 문단의 둘째 줄."],
    ["PARAGRAPH", `${tag} 작업을 하며 부딪힌 문제와 결정을 정리합니다. 무엇을, 왜 그렇게 했는지를 중심으로.`],
    ["LIST_BULLET", JSON.stringify(["문제 정의와 제약", "고려한 대안들", "최종 선택과 트레이드오프"])],
    [
      "CODE",
      JSON.stringify({
        lang: "ts",
        code: "function add(a: number, b: number) {\n  return a + b; // 합을 반환\n}",
      }),
    ],
    ["QUOTE", "좋은 결정은 과정을 남긴다 — 결과만큼 이유가 중요하다."],
    ["IMAGE", item.ogImageUrl ?? "https://picsum.photos/seed/kurl-body/1200/700"],
    ["H2", "측정"],
    ["PARAGRAPH", "도입 전후를 같은 부하로 비교했다."],
    // 본문에 심은 kurl 숏링크 — 리더에서 라이브 링크 카드로 뜨고, 아웃바운드 url 에 ?post= 가 붙어
    // 이 글이 만든 클릭으로 귀속된다(블로그×숏너 융합). 아래 일반 링크는 kurl 이 아니라 ?post= 가 안 붙는다.
    ["EMBED", "https://kurl.me/abc123"],
    ["PARAGRAPH", "자세한 벤치 방법은 [k6 문서](https://k6.io/docs)를 참고했다."],
    ["TABLE", "| 지표 | 이전 | 이후 |\n|---|---|---|\n| p95 응답 | 180ms | 96ms |\n| 처리량 | 0.8k/s | 1.4k/s |\n| 에러율 | 0.7% | 0.1% |"],
    ["H2", "정리"],
    ["PARAGRAPH", "요약하면, 작은 서비스일수록 단순함이 이긴다. 다음 글에서 이어서 다룬다."],
    ...(item.slug === "spring-tx-propagation" ? importedRows() : []),
    ...(item.slug === "kyoto-workation"
      ? ([
          ["PARAGRAPH", "밤 산책은 유나의 이 노트에서 시작됐다."],
          ["EMBED", "http://localhost/ko/p/yuna/notes/5"],
        ] as Array<[string, string | null]>)
      : []),
    ...(item.slug === "locked-diary"
      ? ([
          ["PARAGRAPH", "동아리 방에서 본 한마디를 옮겨 둔다."],
          ["EMBED", "http://localhost/ko/p/minji/notes/9910"],
        ] as Array<[string, string | null]>)
      : []),
  ];
  return rows.map(([type, content], blockOrder) => ({ type, content, blockOrder, cta: null }));
}

/** Post detail — author + post meta + a body of blocks. First 3 posts belong to a series so the
 * on-post series UI can be exercised (slugs line up with mockSeriesDetail("nextjs-deep-dive")). */
export function mockPostDetail(
  _username: string,
  slug: string,
  access: MockAccess = { viewer: false, render: "server" },
): PublicPostDetail | null {
  const guarded = protectedDetail(slug, access);
  if (guarded !== undefined) return guarded;
  const item = READABLE_ITEMS.find((i) => i.slug === slug) ?? ALL_ITEMS[0];
  const idx = READABLE_ITEMS.indexOf(item);
  const inSeries = idx >= 0 && idx < 3;
  const ref = (i: number) => ({ slug: ALL_ITEMS[i].slug, title: ALL_ITEMS[i].title });
  return {
    author: item.author,
    post: toListItem(item, idx),
    blocks: sampleBlocks(item),
    series: inSeries
      ? {
          slug: "nextjs-deep-dive",
          title: "Next.js 깊게 파기",
          position: idx + 1,
          total: 3,
          prev: idx > 0 ? ref(idx - 1) : null,
          next: idx < 2 ? ref(idx + 1) : null,
        }
      : mixedSeriesNav(item.slug),
  };
}

// ─── Series that hold notes too ─────────────────────────────────────────────────

type MockMember = { type: "POST"; slug: string } | { type: "NOTE"; id: number };

/** @dohyun's notes that sit in a series — the note mocks serve them as his notes too. */
export const MOCK_SERIES_NOTES: SeriesNoteSummary[] = [
  {
    id: 40,
    body: "이름 하나 바꾸는 데 하루를 썼다. 다음 사람이 덜 헤매면 그걸로 됐다.",
    contentWarning: null,
    excerpt: "이름 하나 바꾸는 데 하루를 썼다. 다음 사람이 덜 헤매면 그걸로 됐다.",
    createdAt: "2026-05-25T15:00:00Z",
  },
  {
    id: 41,
    body: "회고를 쓰다 보니 팀 이야기가 길어졌다. 이름은 다 뺐다.",
    contentWarning: "팀 회고 — 조금 무거운 이야기",
    excerpt: "팀 회고 — 조금 무거운 이야기",
    createdAt: "2026-05-18T10:00:00Z",
  },
  {
    id: 42,
    body: "짧게 자주 쓰기로 했다. 길게 쓰려고 하면 안 쓰게 되니까.",
    contentWarning: null,
    excerpt: "짧게 자주 쓰기로 했다. 길게 쓰려고 하면 안 쓰게 되니까.",
    createdAt: "2026-05-17T10:00:00Z",
  },
];

const MIXED_SERIES: { series: PublicSeriesListItem; members: MockMember[] }[] = [
  {
    series: { id: 904, slug: "refactoring-diary", title: "리팩터링 일지", postCount: 2, itemCount: 3, tags: ["개발", "리팩터링"] },
    members: [
      { type: "POST", slug: "spring-tx-propagation" },
      { type: "NOTE", id: 40 },
      { type: "POST", slug: "first-commit-retro" },
    ],
  },
  {
    series: { id: 905, slug: "short-thoughts", title: "짧은 생각들", postCount: 0, itemCount: 2, tags: [] },
    members: [
      { type: "NOTE", id: 42 },
      { type: "NOTE", id: 41 },
    ],
  },
];

const seriesNote = (id: number) => MOCK_SERIES_NOTES.find((n) => n.id === id)!;

function memberLink(member: MockMember): SeriesItemLink {
  if (member.type === "NOTE") {
    return { type: "NOTE", slug: null, noteId: member.id, title: seriesNote(member.id).excerpt ?? "" };
  }
  const post = READABLE_ITEMS.find((i) => i.slug === member.slug)!;
  return { type: "POST", slug: post.slug, noteId: null, title: post.title };
}

function mixedItems(members: MockMember[]): PublicSeriesItem[] {
  return members.map((member) => {
    if (member.type === "NOTE") return { type: "NOTE", post: null, note: seriesNote(member.id) };
    const idx = READABLE_ITEMS.findIndex((i) => i.slug === member.slug);
    return { type: "POST", post: toListItem(READABLE_ITEMS[idx], idx), note: null };
  });
}

function mixedSeriesNav(slug: string): PublicPostDetail["series"] {
  const owner = MIXED_SERIES.find((m) => m.members.some((x) => x.type === "POST" && x.slug === slug));
  if (!owner) return null;
  const members = owner.members;
  const posts = members.filter((x): x is Extract<MockMember, { type: "POST" }> => x.type === "POST");
  const at = members.findIndex((x) => x.type === "POST" && x.slug === slug);
  const postAt = posts.findIndex((x) => x.slug === slug);
  const postRef = (i: number) => {
    const link = memberLink(posts[i]);
    return { slug: link.slug as string, title: link.title };
  };
  return {
    slug: owner.series.slug,
    title: owner.series.title,
    position: postAt + 1,
    total: posts.length,
    prev: postAt > 0 ? postRef(postAt - 1) : null,
    next: postAt < posts.length - 1 ? postRef(postAt + 1) : null,
    itemPosition: at + 1,
    itemTotal: members.length,
    prevItem: at > 0 ? memberLink(members[at - 1]) : null,
    nextItem: at < members.length - 1 ? memberLink(members[at + 1]) : null,
  };
}

export function mockNoteSeries(noteId: number): NoteSeriesNav | null {
  const owner = MIXED_SERIES.find((m) => m.members.some((x) => x.type === "NOTE" && x.id === noteId));
  if (!owner) return null;
  const at = owner.members.findIndex((x) => x.type === "NOTE" && x.id === noteId);
  return {
    slug: owner.series.slug,
    title: owner.series.title,
    position: at + 1,
    total: owner.members.length,
    prev: at > 0 ? memberLink(owner.members[at - 1]) : null,
    next: at < owner.members.length - 1 ? memberLink(owner.members[at + 1]) : null,
  };
}

function followingSeriesNote(id: number): FollowingSeriesNote {
  const owner = MIXED_SERIES.find((m) => m.members.some((x) => x.type === "NOTE" && x.id === id))!;
  return {
    ...seriesNote(id),
    author: AUTHORS.dohyun,
    series: { id: owner.series.id, slug: owner.series.slug, title: owner.series.title },
  };
}

const MOCK_SERIES: PublicSeriesListItem[] = [
  {
    id: 901,
    slug: "nextjs-deep-dive",
    title: "Next.js 깊게 파기",
    postCount: 3,
    tags: ["Next.js", "React", "프론트엔드"],
  },
  {
    id: 902,
    slug: "side-project-log",
    title: "사이드 프로젝트 로그",
    postCount: 4,
    tags: ["사이드프로젝트", "회고"],
  },
  {
    id: 903,
    slug: "spring-in-depth",
    title: "Spring 인 뎁스",
    postCount: 5,
    tags: ["Spring", "백엔드", "Next.js"],
  },
];

export function mockSeriesList(username: string): PublicSeriesList {
  return { author: resolveAuthor(username), series: [...MOCK_SERIES, ...MIXED_SERIES.map((m) => m.series)] };
}

export function mockSeriesDetail(username: string, slug: string): PublicSeriesDetail {
  const mixed = MIXED_SERIES.find((m) => m.series.slug === slug);
  if (mixed) {
    const items = mixedItems(mixed.members);
    const posts = items.flatMap((item) => (item.post ? [item.post] : []));
    return { author: resolveAuthor(username), series: mixed.series, posts, items };
  }
  const series = MOCK_SERIES.find((s) => s.slug === slug) ?? MOCK_SERIES[0];
  const posts = ALL_ITEMS.slice(0, series.postCount).map((it, i) => toListItem(it, i));
  return { author: resolveAuthor(username), series, posts };
}

// Cross-author active series for the feed's discovery cards, most recently active first.
const MOCK_DISCOVER_SERIES: PublicSeriesCard[] = [
  {
    // 전 에피소드 무이미지 — 시리즈 덱의 워터마크 숫자 표지(이미지 없는 장)를 눈으로 확인하는 용도.
    id: 3,
    author: AUTHORS.haruka,
    slug: "quiet-architecture-notes",
    title: "조용한 아키텍처 노트",
    postCount: 4,
    lastPublishedAt: "2026-06-08T09:00:00Z",
    posts: [
      { slug: "hexagonal-too-much", title: "헥사고날 아키텍처, 작은 서비스에 과했을까" },
      { slug: "typescript-generics-hard", title: "타입스크립트 제네릭이 어려운 진짜 이유" },
      { slug: "design-tokens-to-tailwind", title: "디자인 시스템 토큰을 Tailwind로 옮기며" },
      { slug: "spring-tx-propagation", title: "Spring Boot 트랜잭션 전파, 다시 정리" },
    ],
  },
  {
    id: 1,
    author: AUTHORS.dohyun,
    slug: "nextjs-deep-dive",
    title: "Next.js 깊게 파기",
    postCount: 4,
    lastPublishedAt: "2026-05-30T09:00:00Z",
    posts: [
      { slug: "nextjs-14-app-router-blog", title: "Next.js 14 App Router로 블로그를 다시 만든 이유", ogImageUrl: "https://picsum.photos/seed/ep1/600/760" },
      { slug: "spring-tx-propagation", title: "App Router의 데이터 패칭 다시 보기" },
      { slug: "naming-things", title: "서버 액션으로 폼을 다루는 법", ogImageUrl: "https://picsum.photos/seed/ep3/600/760" },
    ],
  },
  {
    id: 2,
    author: AUTHORS.minji,
    slug: "side-project-log",
    title: "사이드 프로젝트 로그",
    postCount: 6,
    lastPublishedAt: "2026-05-24T09:00:00Z",
    posts: [
      { slug: "killed-side-project", title: "사이드 프로젝트를 6개월 만에 접은 이야기" },
      { slug: "pricing-experiment-free-to-pro", title: "1인 개발자의 가격 정책 실험" },
    ],
  },
];

function mixedCard(slug: string): PublicSeriesCard {
  const { series, members } = MIXED_SERIES.find((m) => m.series.slug === slug)!;
  const items = members.map((member) => {
    const link = memberLink(member);
    const cover = member.type === "POST" ? (READABLE_ITEMS.find((i) => i.slug === member.slug)?.ogImageUrl ?? null) : null;
    return { ...link, ogImageUrl: cover };
  });
  return {
    id: series.id,
    author: AUTHORS.dohyun,
    slug: series.slug,
    title: series.title,
    postCount: series.postCount,
    itemCount: series.itemCount,
    lastPublishedAt: "2026-05-25T15:00:00Z",
    posts: items.flatMap((item) => (item.type === "POST" && item.slug ? [{ slug: item.slug, title: item.title }] : [])),
    items,
  };
}

/** Subscribed series for the home "시리즈" tab — a few of the discover series as if subscribed. */
export function mockSubscribedSeries(): PublicSeriesCard[] {
  return [...MOCK_DISCOVER_SERIES.slice(0, 2), mixedCard("refactoring-diary")];
}
