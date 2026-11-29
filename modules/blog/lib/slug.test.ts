import { describe, expect, it } from "vitest";
import { isSavableSlug, normalizeSlugInput, randomPostSlug, slugForSave } from "./slug";

const BACKEND_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

describe("slug normalization", () => {
  it("the reported case saves as a backend-valid slug (no repeated/trailing hyphens)", () => {
    const saved = slugForSave("QA Slug ... 한글 symbols!");
    expect(saved).toBe("qa-slug-symbols");
    expect(saved).toMatch(BACKEND_SLUG);
  });

  it("collapses runs and drops a leading hyphen during input", () => {
    expect(normalizeSlugInput("!! Hello   World !!")).toBe("hello-world-");
    expect(normalizeSlugInput("---a")).toBe("a");
  });

  it("keeps a trailing hyphen while typing so 'a-' can become 'a-b'", () => {
    expect(normalizeSlugInput("a-")).toBe("a-");
    expect(normalizeSlugInput("a-b")).toBe("a-b");
  });

  it("slugForSave trims the trailing hyphen", () => {
    expect(slugForSave("a-")).toBe("a");
    expect(slugForSave("my-post-")).toBe("my-post");
  });

  it("a slug of Korean only or a single character is not savable", () => {
    expect(isSavableSlug("한글 주소")).toBe(false);
    expect(isSavableSlug("")).toBe(false);
    expect(isSavableSlug("a-")).toBe(false);
    expect(isSavableSlug("ab")).toBe(true);
    expect(isSavableSlug("글-qa")).toBe(true);
  });

  it("a made-up address is a plain eight characters the backend accepts, with no draft marker", () => {
    for (let i = 0; i < 200; i++) {
      const slug = randomPostSlug();
      expect(slug).toMatch(/^[a-z0-9]{8}$/);
      expect(slugForSave(slug)).toBe(slug);
      expect(slug).not.toContain("draft");
    }
  });
});
