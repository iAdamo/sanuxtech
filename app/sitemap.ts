import type { MetadataRoute } from "next";
import { getLabPosts, getShippableProducts, isLabVisible } from "@/services/content";
import { siteUrl } from "@/lib/site-url";

/** NFR-08. Only pages that exist: no concept pages, no Lab until it ships, no drafts. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const fixed = ["", "/products", "/build", "/company", "/contact"].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));
  const products = getShippableProducts().map((p) => ({
    url: `${base}/products/${p.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));
  const lab = isLabVisible()
    ? [
        { url: `${base}/lab`, changeFrequency: "weekly" as const, priority: 0.6 },
        ...getLabPosts()
          .filter((p) => !p.draft)
          .map((p) => ({ url: `${base}/lab/${p.slug}`, lastModified: p.date, priority: 0.6 })),
      ]
    : [];
  return [...fixed, ...products, ...lab];
}
