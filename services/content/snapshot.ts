/**
 * Runtime content snapshot.
 *
 * Pages are prerendered at build time and read content/ from disk. The API
 * routes, /build/thanks and the shared layout can run on request, and on
 * Cloudflare Workers there is no disk to read. So the build writes the few
 * things they need (site settings, product names and statuses, packages, how
 * many Lab posts are published) to snapshot.generated.json, which is bundled
 * into the worker.
 *
 * snapshot.test.ts fails if the committed file is out of date with content/.
 * Fix it with `pnpm content:snapshot`.
 */
import { loadLabPosts, loadPackages, loadProducts, loadSite, DEFAULT_CONTENT_DIR } from "./load.ts";

export function buildSnapshot(contentDir = DEFAULT_CONTENT_DIR) {
  return {
    site: loadSite(contentDir),
    // Product bodies are only used by prerendered pages.
    products: loadProducts(contentDir).map((p) => {
      const { body, ...rest } = p;
      void body;
      return rest;
    }),
    packages: loadPackages(contentDir),
    publishedLabPosts: loadLabPosts({ includeDrafts: false }, contentDir).length,
  };
}

export type ContentSnapshot = ReturnType<typeof buildSnapshot>;

export function serializeSnapshot(snapshot: ContentSnapshot): string {
  return `${JSON.stringify(snapshot, null, 2)}\n`;
}
