import Link from "next/link";
import { ProductFamily, toFamilyItem } from "@/components/ProductFamily";
import { ExploringStrip } from "@/components/ExploringStrip";
import { ProductStage } from "@/components/ProductStage";
import { buttonClass } from "@/components/button";
import { getConcepts, getFixedPackages, getLabPosts, getShippableProducts, getSite, isLabVisible } from "@/services/content";
import { homeFacts } from "@/lib/facts";
import { formatUsd } from "@/services/payments/pricing";
import styles from "./page.module.css";

export default function HomePage() {
  const products = getShippableProducts();
  const concepts = getConcepts();
  const packages = getFixedPackages();
  const labPosts = isLabVisible() ? getLabPosts().slice(0, 2) : [];
  const facts = homeFacts(products, getSite().location);
  // Products people can use come first on the stage; the first is the centre phone.
  const stage = [...products].sort((a, b) => rank(a.status) - rank(b.status) || a.order - b.order);
  const from = packages.length ? Math.min(...packages.map((p) => p.priceUsd)) : null;

  return (
    <>
      {/* AC-01: the thesis and the products on their phones, then the family with live status badges. */}
      <section className={`container ${styles.hero}`} aria-labelledby="hero-title">
        <div className={styles.heroText}>
          <h1 id="hero-title" className={styles.headline}>
            Sanux makes products.
          </h1>
          <p className={`lead ${styles.heroLead}`}>
            We are a studio in Lagos with a growing family of products. Each one has its own name and its own home on the web. When
            we&apos;re not building our own, we build yours.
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
        <ProductStage products={stage} />
      </section>

      <section className={styles.facts} aria-label="Sanux in numbers">
        <dl className={`container ${styles.factList}`}>
          {facts.map((f) => (
            <div key={f.label}>
              <dt className={styles.factLabel}>{f.label}</dt>
              <dd className={styles.factValue}>{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="container section" aria-labelledby="family-title">
        <div className={styles.sectionHead}>
          <h2 id="family-title" className="section-title">
            The products
          </h2>
          <p className={styles.sectionNote}>The badge next to each product says where it stands today.</p>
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
              We build for clients the way we build our own products. Fixed-scope packages you can buy today, priced in US dollars, or a
              brief for anything bigger.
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

/** Live and beta products lead the stage: they are the ones a visitor can open today. */
function rank(status: string): number {
  return status === "live" ? 0 : status === "beta" ? 1 : 2;
}
