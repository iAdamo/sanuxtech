import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { ProductFilter } from "@/components/ProductFilter";
import { toFamilyItem } from "@/components/ProductFamily";
import { ExploringStrip } from "@/components/ExploringStrip";
import { getConcepts, getSectors, getShippableProducts } from "@/services/content";

export const metadata: Metadata = {
  title: "Products",
  description: "Every product Sanux makes, with where each one stands today: live, beta, coming soon or building.",
  alternates: { canonical: "/products" },
};

/** AC-02: every shippable product, filterable by status and sector. Concepts only in the strip (AC-05). */
export default function ProductsPage() {
  const products = getShippableProducts();
  const sectors = getSectors().map((s) => ({ slug: s.slug, name: s.name }));
  return (
    <>
      <PageHeader
        title="Products"
        lead="Everything Sanux makes, with where each one stands today."
      />
      <section className="container" style={{ paddingBottom: "var(--section)" }} aria-label="All products">
        <ProductFilter items={products.map(toFamilyItem)} sectors={sectors} />
        <ExploringStrip concepts={getConcepts()} />
      </section>
    </>
  );
}
