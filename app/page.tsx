import Link from "next/link";
import { ProductFamily, toFamilyItem } from "@/components/ProductFamily";
import { ExploringStrip } from "@/components/ExploringStrip";
import { buttonClass } from "@/components/button";
import { getConcepts, getFixedPackages, getLabPosts, getShippableProducts, isLabVisible } from "@/services/content";
import { formatUsd } from "@/services/payments/pricing";
import styles from "./page.module.css";

export default function HomePage() {
  const products = getShippableProducts();
  const concepts = getConcepts();
  const packages = getFixedPackages();
  const labPosts = isLabVisible() ? getLabPosts().slice(0, 2) : [];
  const from = packages.length ? Math.min(...packages.map((p) => p.priceUsd)) : null;

  return (
    <>
      {/* AC-01: the thesis, then the family with live status badges. */}
      <section className={`container ${styles.hero}`} aria-labelledby="hero-title">
        <h1 id="hero-title" className={styles.headline}>
          Sanux makes products.
        </h1>
        <div className={styles.heroBody}>
          <p className="lead">
            We are a studio in Lagos with a growing family of products. Each one has its own name and its own home on the
            web. When we&apos;re not building our own, we build yours.
          </p>
          <div className={styles.heroActions}>
            <Link href="/products" className={buttonClass("primary")}>
              See the products
            </Link>
            <Link href="/build" className={buttonClass("secondary")}>
              Build with Sanux
            </Link>
          </div>
        </div>
      </section>

      <section className="container section" aria-labelledby="family-title">
        <div className={styles.sectionHead}>
          <h2 id="family-title" className="section-title">
            The products
          </h2>
          <p className={styles.sectionNote}>
            The badge next to each product says where it stands today.
          </p>
        </div>
        <ProductFamily items={products.map(toFamilyItem)} animate />
        <ExploringStrip concepts={concepts} />
      </section>

      <section className={styles.build} aria-labelledby="build-title">
        <div className={`container ${styles.buildInner}`}>
          <div>
            <h2 id="build-title" className="section-title">
              Have something to build?
            </h2>
            <p className={styles.buildLead}>
              We build for clients the way we build our own products. Fixed-scope packages you can buy today, priced in US
              dollars, or a brief for anything bigger.
            </p>
          </div>
          <ul className={styles.packages} role="list">
            {packages.map((p) => (
              <li key={p.slug}>
                <span className={styles.packageName}>{p.name}</span>
                <span className={styles.packagePrice}>{formatUsd(p.priceUsd)}</span>
              </li>
            ))}
            <li>
              <span className={styles.packageName}>Custom engagement</span>
              <span className={styles.packagePrice}>Quoted from your brief</span>
            </li>
          </ul>
          <div className={styles.buildActions}>
            <Link href="/build" className={buttonClass("primary")}>
              {from ? `See packages from ${formatUsd(from)}` : "See how it works"}
            </Link>
            <Link href="/build#brief" className={buttonClass("quiet")}>
              Send a brief
            </Link>
          </div>
        </div>
      </section>

      {labPosts.length > 0 ? (
        <section className="container section" aria-labelledby="lab-title">
          <div className={styles.sectionHead}>
            <h2 id="lab-title" className="section-title">
              From the Lab
            </h2>
            <p className={styles.sectionNote}>Notes on what we build and how.</p>
          </div>
          <ul className={styles.posts} role="list">
            {labPosts.map((post) => (
              <li key={post.slug}>
                <Link href={`/lab/${post.slug}`} className={styles.postLink}>
                  {post.title}
                </Link>
                <p className={styles.postSummary}>{post.summary}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
