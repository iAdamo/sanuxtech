# services/analytics

- `track.ts` (browser): sends a named event to Plausible when its script is loaded, otherwise does
  nothing. Event names map to the PRD's success metrics. No cookies.
- `log.ts` (server): one JSON line per event (`{ at, event, ...fields }`) for the host's logs (Cloudflare Workers logs). Never logs
  secrets or message bodies.
