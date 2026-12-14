# services/mail

`createMailer(env)` returns one of three transports:

- `resend`: `RESEND_API_KEY` and `MAIL_FROM` set. Plain-text email via the Resend REST API.
- `console`: not production and not configured. Prints the email.
- `missing`: production and not configured. Every send throws `MailNotConfiguredError`, so forms
  report failure (503) instead of claiming a message went out.

All site email goes to Sanux's inbox. The visitor's address goes in `reply_to`, never `to`, so the
forms can't be used to send mail to strangers. `safeHeader` strips line breaks from subjects.

Tests: `mailer.test.ts`.
