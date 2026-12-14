import { loadSite } from "@/services/content/load";

/**
 * Canonical origin for metadata, sitemap, OG images and Paystack callbacks.
 * SITE_URL wins (so preview deploys point at themselves); otherwise the url
 * in content/site.yaml. Never ends with a slash.
 */
export function siteUrl(): string {
  const raw = process.env.SITE_URL || loadSite().url;
  return raw.replace(/\/+$/, "");
}
