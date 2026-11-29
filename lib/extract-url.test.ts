import { describe, expect, it } from "vitest";
import { extractUrl, withHttps } from "./extract-url";

describe("extractUrl", () => {
  it("returns a bare URL as is", () => {
    expect(extractUrl("  https://example.com/a?b=1  ")).toBe("https://example.com/a?b=1");
  });

  it("finds the link inside shared text and drops sentence punctuation", () => {
    expect(extractUrl("이거 봐 https://shop.example.com/sale!")).toBe("https://shop.example.com/sale");
    expect(extractUrl("Read this: http://blog.example.com/post.")).toBe("http://blog.example.com/post");
  });

  it("ignores text without an http(s) link", () => {
    expect(extractUrl("")).toBeNull();
    expect(extractUrl("그냥 메모")).toBeNull();
    expect(extractUrl("ftp://files.example.com")).toBeNull();
  });
});

describe("withHttps", () => {
  it.each([
    ["naver.com", "https://naver.com"],
    ["  www.naver.com/some/path?x=1 ", "https://www.naver.com/some/path?x=1"],
    ["sub.example.co.kr:8080/a#b", "https://sub.example.co.kr:8080/a#b"],
    ["EXAMPLE.com", "https://EXAMPLE.com"],
  ])("puts https in front of a bare host: %j", (typed, url) => {
    expect(withHttps(typed)).toBe(url);
  });

  it.each([
    "https://naver.com",
    "http://naver.com/a",
    "ftp://files.example.com/a",
    "mailto:a@example.com",
    "not a url",
    "hello",
    "localhost:3000",
    "a@example.com",
    "",
  ])("leaves %j as typed", (typed) => {
    expect(withHttps(typed)).toBe(typed.trim());
  });
});
