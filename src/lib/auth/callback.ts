const FALLBACK = "/dashboard";

/**
 * Only same-origin, absolute-path callbacks are honoured. Anything that could
 * leave the site (absolute URLs, protocol-relative URLs, backslashes, control
 * characters) falls back to the dashboard.
 */
export function safeCallbackUrl(raw: unknown): string {
  if (typeof raw !== "string") return FALLBACK;

  const value = raw.trim();
  if (value.length === 0 || value.length > 2048) return FALLBACK;
  if (!value.startsWith("/") || value.startsWith("//")) return FALLBACK;
  if (value.includes("\\")) return FALLBACK;
  if (/[\u0000-\u001f\u007f]/.test(value)) return FALLBACK;

  return value;
}
