import { describe, expect, it } from "vitest";
import { hasAuthorName, namedOnly } from "./named-author";

describe("hasAuthorName", () => {
  it("accepts a row whose author has a username", () => {
    expect(hasAuthorName({ author: { username: "dohyun" } })).toBe(true);
  });

  it.each([null, undefined, "", "   "])("rejects username %j", (username) => {
    expect(hasAuthorName({ author: { username } })).toBe(false);
  });

  it("rejects a row without an author", () => {
    expect(hasAuthorName({ author: null })).toBe(false);
    expect(hasAuthorName({})).toBe(false);
    expect(hasAuthorName(null)).toBe(false);
  });
});

describe("namedOnly", () => {
  it("drops only the nameless rows and keeps the order", () => {
    const rows = [
      { id: 1, author: { username: "a" } },
      { id: 2, author: { username: null } },
      { id: 3, author: { username: "c" } },
    ];
    expect(namedOnly(rows).map((r) => r.id)).toEqual([1, 3]);
  });

  it("reads a missing list as empty", () => {
    expect(namedOnly(undefined)).toEqual([]);
    expect(namedOnly(null)).toEqual([]);
  });
});
