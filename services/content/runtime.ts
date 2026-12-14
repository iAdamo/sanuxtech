/**
 * Content for code that can run on request: the API routes, /build/thanks and
 * the shared layout (which also renders around those pages).
 *
 * In production it reads the snapshot bundled at build time, never the disk,
 * so it works on Cloudflare Workers. In `next dev`, or in a drafts build, it
 * reads content/ directly so edits show up straight away.
 * See ./snapshot.ts.
 */
import "server-only";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import snapshot from "./snapshot.generated.json" with { type: "json" };
import * as disk from "./index.ts";
import { SiteSettings } from "../../contracts/site.ts";
import { ProductFrontmatter } from "../../contracts/product.ts";
import { ServicePackageFrontmatter, type FixedPackage } from "../../contracts/service.ts";
import { isShippable } from "./status.ts";

// Parse once at startup: a hand-edited or stale file fails loudly, not halfway through a payment.
const site = SiteSettings.parse(snapshot.site);
const products = ProductFrontmatter.array().parse(snapshot.products);
const packages = z
  .array(z.intersection(ServicePackageFrontmatter, z.object({ body: z.string() })))
  .parse(snapshot.packages);
const publishedLabPosts = z.number().int().nonnegative().parse(snapshot.publishedLabPosts);

// Read the disk only in dev or a drafts build, and only where content/ exists.
// On Workers there is no content/ (and NODE_ENV can read as "development" under
// `wrangler dev`), so this stays on the snapshot.
let contentOnDisk: boolean | undefined;
const live = () => {
  if (!disk.includeDrafts()) return false;
  contentOnDisk ??= fs.existsSync(path.join(process.cwd(), "content", "site.yaml"));
  return contentOnDisk;
};

export const getRuntimeSite = () => (live() ? disk.getSite() : site);

export const getRuntimeShippableProducts = () =>
  live() ? disk.getShippableProducts() : products.filter((p) => isShippable(p.status));

export const getRuntimeFixedPackages = (): FixedPackage[] =>
  live() ? disk.getFixedPackages() : packages.filter((p): p is FixedPackage => p.kind === "fixed");

export const isRuntimeLabVisible = () =>
  live() ? disk.isLabVisible() : publishedLabPosts >= site.lab.minPublishedPosts;
