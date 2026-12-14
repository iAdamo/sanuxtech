import { getRuntimeSite } from "@/services/content/runtime";

/**
 * Canonical origin for metadata, sitemap, OG images and Paystack callbacks.
 * SITE_URL wins (so preview deploys point at themselves); otherwise the url
 * in content/site.yaml (from the bundled snapshot, so it also works on
 * Cloudflare Workers). Never ends with a slash.
 */
export function siteUrl(): string {
  const raw = process.env.SITE_URL || getRuntimeSite().url;
  return raw.replace(/\/+$/, "");
}
