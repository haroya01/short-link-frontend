type MaybeNamed = { author?: { username?: string | null } | null } | null | undefined;

export function hasAuthorName(item: MaybeNamed): boolean {
  const username = item?.author?.username;
  return typeof username === "string" && username.trim() !== "";
}

export function namedOnly<T extends MaybeNamed>(items: readonly T[] | null | undefined): T[] {
  return Array.isArray(items) ? items.filter(hasAuthorName) : [];
}
