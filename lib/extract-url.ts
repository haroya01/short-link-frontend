export function isHttpUrl(s: string): boolean {
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

const URL_IN_TEXT = /https?:\/\/[^\s<>"'「」()]+/i;

/**
 * The first http(s) link in pasted or shared text — share sheets and clipboards often carry a
 * sentence around the URL ("이거 봐 https://… !"). Trailing punctuation that belongs to the
 * sentence is dropped.
 */
export function extractUrl(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (isHttpUrl(trimmed)) return trimmed;
  const match = trimmed.match(URL_IN_TEXT);
  if (!match) return null;
  const candidate = match[0].replace(/[.,!?;:]+$/, "");
  return isHttpUrl(candidate) ? candidate : null;
}

const BARE_HOST = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9](?::\d{1,5})?(?:[/?#]\S*)?$/i;

/** `naver.com/a` → `https://naver.com/a`. Anything that already has a scheme, or does not read as a host, is returned as typed. */
export function withHttps(input: string): string {
  const typed = input.trim();
  return BARE_HOST.test(typed) ? `https://${typed}` : typed;
}
