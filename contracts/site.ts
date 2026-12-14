import { z } from "zod";

/** content/site.yaml: the few site-wide settings that are content, not code. */
export const SiteSettings = z.object({
  name: z.string().min(1),
  legalName: z.string().min(1),
  url: z.string().url(),
  location: z.string().min(1),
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
