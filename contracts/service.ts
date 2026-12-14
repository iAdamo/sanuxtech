import { z } from "zod";

/**
 * Build with Sanux offers (PRD section 07).
 * - fixed: defined deliverables, USD price, bought directly via Paystack.
 * - custom: brief -> quote. No price, no instant payment.
 */
export const ServicePackageFrontmatter = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("fixed"),
    name: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    summary: z.string().min(1).max(160),
    /** Whole US dollars. Clients only ever see USD on the site. */
    priceUsd: z.number().int().positive().max(100_000),
    timeline: z.string().min(1),
    deliverables: z.array(z.string().min(1)).min(1),
    order: z.number().int().default(100),
    /** true until Adam confirms this package and its price (Q-03). */
    placeholder: z.boolean().default(false),
  }),
  z.object({
    kind: z.literal("custom"),
    name: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    summary: z.string().min(1).max(160),
    timeline: z.string().min(1),
    deliverables: z.array(z.string().min(1)).min(1),
    order: z.number().int().default(100),
    placeholder: z.boolean().default(false),
  }),
]);
export type ServicePackageFrontmatter = z.infer<typeof ServicePackageFrontmatter>;
export type ServicePackage = ServicePackageFrontmatter & { body: string };
export type FixedPackage = Extract<ServicePackage, { kind: "fixed" }>;
