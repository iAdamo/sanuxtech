/**
 * Status labels, kept apart from status.ts so client components can show a
 * badge without pulling zod (via the contracts) into the browser bundle.
 */
import type { ProductStatus } from "../../contracts/product.ts";

export type StatusMeta = { label: string; description: string };

export const STATUS_META: Record<ProductStatus, StatusMeta> = {
  live: { label: "Live", description: "Available now. You can use it today." },
  beta: { label: "Beta", description: "Open for early users while we finish it." },
  "coming-soon": { label: "Coming soon", description: "Built in the open, not yet released." },
  building: { label: "Building", description: "In active development." },
  concept: { label: "Concept", description: "An idea we are exploring. Not a product yet." },
};
