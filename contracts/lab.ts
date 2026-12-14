import { z } from "zod";

export const LabPostFrontmatter = z.object({
  title: z.string().min(1).max(110),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  summary: z.string().min(1).max(200),
  author: z.string().min(1),
  /** ISO date, YYYY-MM-DD. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  tags: z.array(z.string().min(1)).default([]),
  /** Product slugs this post relates to, for internal linking. */
  products: z.array(z.string()).default([]),
  /** Drafts never render in production. */
  draft: z.boolean().default(false),
});
export type LabPostFrontmatter = z.infer<typeof LabPostFrontmatter>;
export type LabPost = LabPostFrontmatter & { body: string; readingMinutes: number };
