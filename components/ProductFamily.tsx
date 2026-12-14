import Link from "next/link";
import type { Product } from "@/contracts/product";
import { BrandTile } from "./BrandTile";
import { StatusBadge } from "./StatusBadge";
import styles from "./ProductFamily.module.css";

export type FamilyItem = Pick<Product, "slug" | "name" | "tagline" | "status" | "statusNote" | "domain" | "brand" | "sector">;

export function toFamilyItem(p: Product): FamilyItem {
  return {
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    status: p.status,
    statusNote: p.statusNote,
    domain: p.domain,
    brand: p.brand,
    sector: p.sector,
  };
}

/**
 * The family index: one row per product, name set large. This list is the
 * site's signature element: the reveal that these separate brands are all
 * made by one studio. Rows, not cards, so it reads as a family, not a
 * catalogue.
 */
export function ProductFamily({
  items,
  headingLevel = 3,
  animate = false,
}: {
  items: FamilyItem[];
  headingLevel?: 2 | 3;
  animate?: boolean;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className={`${styles.list} ${animate ? styles.animate : ""}`} role="list">
      {items.map((p, i) => (
        <li
          key={p.slug}
          className={styles.row}
          data-status={p.status}
          data-sector={p.sector}
          style={{ ["--i" as string]: i, ["--brand" as string]: p.brand.color, ["--len" as string]: p.name.length }}
        >
          <BrandTile product={p} size={44} />
          <div className={styles.main}>
            <Heading className={styles.name}>
              <Link href={`/products/${p.slug}`} className={styles.link}>
                {p.name}
              </Link>
            </Heading>
            <p className={styles.tagline}>{p.tagline}</p>
          </div>
          <div className={styles.side}>
            <StatusBadge status={p.status} note={p.statusNote} />
            {p.domain ? <span className={styles.domain}>{p.domain}</span> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
