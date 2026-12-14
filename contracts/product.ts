import { z } from "zod";

/**
 * Product status is the site's honesty mechanism (PRD section 06).
 * It drives the badge, the primary call to action, and whether a product
 * gets a page at all. `concept` never gets a page (AC-05).
 */
export const PRODUCT_STATUSES = ["live", "beta", "coming-soon", "building", "concept"] as const;
export const ProductStatus = z.enum(PRODUCT_STATUSES);
export type ProductStatus = z.infer<typeof ProductStatus>;

/** Statuses that get a full product page and a card in the grid. */
export const SHIPPABLE_STATUSES = ["live", "beta", "coming-soon", "building"] as const satisfies readonly ProductStatus[];

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "must be a 6-digit hex color like #102343");
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "must be kebab-case: lowercase letters, digits, dashes");

/** A bare hostname, no scheme, no path: companiescenter.com */
const domain = z
  .string()
  .regex(/^(?!https?:)[a-z0-9-]+(\.[a-z0-9-]+)+$/, "must be a bare domain like example.com, no https:// and no path");

export const ProductMedia = z.object({
  src: z.string().min(1),
  alt: z.string().min(1, "every image needs alt text"),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});
export type ProductMedia = z.infer<typeof ProductMedia>;

export const ProductFrontmatter = z
  .object({
    name: z.string().min(1),
    slug,
    tagline: z.string().min(1).max(90, "keep the tagline to one line (90 chars)"),
    status: ProductStatus,
    /** Short qualifier shown beside the badge, e.g. "v2 in build". */
    statusNote: z.string().max(40).optional(),
    sector: slug,
    domain: domain.optional(),
    /** Order in grids and lists; lower comes first. */
    order: z.number().int().default(100),
    brand: z.object({
      color: hexColor,
      /** Text color to use on top of brand.color. */
      onColor: hexColor,
      /** true until the product's real brand color is confirmed. */
      placeholder: z.boolean().default(false),
    }),
    /** Optional override for the status-derived CTA (Q-02: e.g. "Coming back soon"). */
    cta: z
      .object({
        label: z.string().min(1).max(30),
        href: z.string().min(1),
      })
      .optional(),
    media: z.array(ProductMedia).default([]),
    /** true while the page copy is a draft Adam has not signed off. */
    draftCopy: z.boolean().default(false),
  })
  .superRefine((p, ctx) => {
    if ((p.status === "live" || p.status === "beta") && !p.domain && !p.cta) {
      ctx.addIssue({
        code: "custom",
        path: ["domain"],
        message: `a ${p.status} product needs a domain to link out to`,
      });
    }
  });
export type ProductFrontmatter = z.infer<typeof ProductFrontmatter>;

export type Product = ProductFrontmatter & {
  /** MDX body source. */
  body: string;
};

export const Sector = z.object({
  slug,
  name: z.string().min(1),
  description: z.string().min(1),
});
export type Sector = z.infer<typeof Sector>;
