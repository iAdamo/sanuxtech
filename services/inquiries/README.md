# services/inquiries

`handleContact(input, deps)` serves `/api/contact` for four kinds of message: `contact`, `brief`
(custom engagement, AC-09), `waitlist` (coming-soon products) and `updates` (building products).

Order: rate limit (429 with Retry-After) -> validate (400 with field errors) -> product accepts
sign-ups -> honeypot (fake success, nothing sent) -> email Sanux (502/503 if it fails).

`rate-limit.ts` is an in-memory fixed window per client IP. Per instance only; the honeypot and the
mail provider's own limits are the other layers.

Tests: `handle.test.ts`.
