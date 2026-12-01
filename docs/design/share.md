# Read-only share links

## Token

A share token is 32 random bytes encoded as base64url: 43 URL-safe characters. It is validated
before any database lookup, so malformed tokens never reach a query.

## Lifecycle

- One row per attempt (`attempt_id` unique). Creating a share twice returns the same token.
- Revoking sets `revoked_at` and keeps the row, so the token can never be reused by another
  attempt. Sharing again reactivates the same link.
- Only scored attempts can be shared; a draft returns `not_scored`.

## Public page

`/s/[token]` renders without a session: the design as a read-only canvas, the score and band, the
challenge title and every stored check. It never renders a user name, email, avatar or id, and the
payload is built from an explicit allow-list rather than a spread attempt row. Unknown and revoked
tokens return the same 404.

The page is `noindex, nofollow`. The Open Graph image (1200×630) shows only the challenge title,
score and band.
