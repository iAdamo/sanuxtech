# services/http

Helpers for route handlers, on the plain `Request`/`Response` types:

- `readJson(req, maxBytes)`: requires `application/json`, caps size (413), rejects bad JSON (400).
- `readText(req, maxBytes)`: raw body for the webhook signature check.
- `clientKey(req)`: first `X-Forwarded-For` hop, for rate limiting.
- `json(body, status)`: JSON response with `cache-control: no-store`.

Tests: `request.test.ts`.
