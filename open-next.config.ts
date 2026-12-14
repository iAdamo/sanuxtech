// OpenNext adapter config for Cloudflare Workers.
// Every page is prerendered and nothing revalidates, so prerendered pages are
// served straight from the Worker's static assets. No R2 bucket or KV needed.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
