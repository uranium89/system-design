import { randomBytes } from "node:crypto";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** 32 random bytes, base64url encoded: 43 URL-safe characters. */
export function newShareToken(): string {
  return randomBytes(32).toString("base64url");
}

export function isValidShareToken(value: string): boolean {
  return TOKEN_PATTERN.test(value);
}
