import Link from "next/link";
import type { ProductFrontmatter } from "@/contracts/product";
import type { SiteSettings } from "@/contracts/site";
import { productUrl } from "@/services/content/status";
import { Logo } from "./Logo";
import { OutboundLink } from "./OutboundLink";
import styles from "./SiteFooter.module.css";

export function SiteFooter({ site, products, labVisible }: { site: SiteSettings; products: ProductFrontmatter[]; labVisible: boolean }) {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.about}>
          <Logo />
          <p className={styles.line}>The studio behind the products below.</p>
          <p className="meta">
            {site.legalName}, {site.location}
          </p>
        </div>

        <nav aria-label="Products" className={styles.col}>
          <h2 className={styles.heading}>Products</h2>
          <ul>
            {products.map((p) => (
              <li key={p.slug}>
                <Link href={`/products/${p.slug}`}>{p.name}</Link>
                {p.domain ? (
                  <OutboundLink href={productUrl(p.domain)} product={p.slug} className={styles.domain}>
                    {p.domain}
                  </OutboundLink>
                ) : null}
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Studio" className={styles.col}>
          <h2 className={styles.heading}>Studio</h2>
          <ul>
            <li>
              <Link href="/build">Build with Sanux</Link>
            </li>
            <li>
              <Link href="/company">Company</Link>
            </li>
            {labVisible ? (
              <li>
                <Link href="/lab">Lab</Link>
              </li>
            ) : null}
            <li>
              <Link href="/contact">Contact</Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className={`container ${styles.base}`}>
        <p className="meta">
          © {year} {site.legalName}, {site.location}.
        </p>
      </div>
    </footer>
  );
}
