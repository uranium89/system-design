const WORDS_PER_MINUTE = 200;

/** 200 words per minute, rounded up, never below one minute. */
export function readingTimeMinutes(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
