/**
 * The site's content API. Pages import from here, never from load.ts directly.
 *
 * Swapping MDX files for a headless CMS (open decision Q-05) means replacing
 * the bodies of these functions; the return types are the contract and pages
 * don't change.
 */
import "server-only";
import { loadLabPosts, loadPackages, loadProducts, loadSectors, loadSite } from "./load.ts";
import { isShippable } from "./status.ts";
import type { FixedPackage } from "../../contracts/service.ts";

/** Drafts render in `next dev` and when CONTENT_INCLUDE_DRAFTS=1 (used by e2e tests). Never in a normal production build. */
export function includeDrafts(): boolean {
  return process.env.NODE_ENV === "development" || process.env.CONTENT_INCLUDE_DRAFTS === "1";
}

export const getSite = () => loadSite();
export const getSectors = () => loadSectors();

/** Every product, including concepts. Use the narrower getters for pages. */
export const getAllProducts = () => loadProducts();

/** Products that get a card and a page (AC-02, AC-05). */
export const getShippableProducts = () => loadProducts().filter((p) => isShippable(p.status));

/** Concepts: only for the quiet "what we're exploring" strip. */
export const getConcepts = () => loadProducts().filter((p) => p.status === "concept");

/** A concept slug returns undefined, so its page 404s (AC-05). */
export const getProduct = (slug: string) => getShippableProducts().find((p) => p.slug === slug);

export const getPackages = () => loadPackages();
export const getFixedPackages = (): FixedPackage[] =>
  loadPackages().filter((p): p is FixedPackage => p.kind === "fixed");

export const getLabPosts = () => loadLabPosts({ includeDrafts: includeDrafts() });
export const getLabPost = (slug: string) => getLabPosts().find((p) => p.slug === slug);

/** The Lab ships only with real articles behind it (PRD risk "Lab abandoned", Q-06). */
export function isLabVisible(): boolean {
  return getLabPosts().length >= getSite().lab.minPublishedPosts;
}
