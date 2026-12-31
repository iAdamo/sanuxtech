import { z } from "zod";

/** content/site.yaml: the few site-wide settings that are content, not code. */
export const SiteSettings = z.object({
  name: z.string().min(1),
  legalName: z.string().min(1),
  url: z.string().url(),
  /** The founder, linked from the Organization schema so search engines can tie the profiles to Sanux. */
  founder: z
    .object({
      name: z.string().min(1),
      sameAs: z.array(z.string().url()).default([]),
    })
    .optional(),
  /** The company's own social profiles (not the founder's). Empty until Sanux has them. */
  sameAs: z.array(z.string().url()).default([]),
  contactEmail: z.string().email(),
  contactEmailPlaceholder: z.boolean().default(false),
  pricing: z.object({
    /**
     * Naira per 1 US dollar. Sanux sets this by hand (PRD section 07, Q-04).
     * Paystack is charged amountUsd * usdToNgn, in kobo.
     */
    usdToNgn: z.number().positive().max(100_000),
    rateUpdatedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    placeholder: z.boolean().default(false),
  }),
  lab: z.object({
    /** The Lab and its nav link stay hidden until this many posts are published (Q-06). */
    minPublishedPosts: z.number().int().min(1).default(1),
  }),
});
export type SiteSettings = z.infer<typeof SiteSettings>;
