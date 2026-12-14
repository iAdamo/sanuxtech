import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { DraftNote } from "@/components/DraftNote";
import { getSectors, getShippableProducts, getSite } from "@/services/content";
import { joinNames } from "@/lib/list";
import styles from "./company.module.css";

export const metadata: Metadata = {
  title: "Company",
  description: "Sanux Technologies is a product studio in Lagos. What we're for, the sectors we work in, and how we work.",
  alternates: { canonical: "/company" },
};

/**
 * AC-10: mission and how we work, honestly sized. No leadership grid, no
 * newsroom, no offices map. Every section here has real content behind it.
 */
export default function CompanyPage() {
  const site = getSite();
  const sectors = getSectors();
  const products = getShippableProducts();

  return (
    <>
      <PageHeader
        title="A studio that makes products"
        lead="Sanux Technologies is a small product studio in Lagos. We make our own products, give each one its own name, and keep them running. We also build for clients."
      >
        <DraftNote>company copy is a first draft from the PRD, waiting on Adam&apos;s edit.</DraftNote>
      </PageHeader>

      <section className="container section" aria-labelledby="mission-title">
        <div className={styles.split}>
          <h2 id="mission-title" className="section-title">
            What we&apos;re for
          </h2>
          <div className={`prose ${styles.body}`}>
            <p>
              Most studios show you a portfolio: work they did for someone else, finished and filed away. We would rather
              show you things you can use today. {joinNames(products.map((p) => p.name))} are real products
              with their own names and domains. They are not case studies, and they don&apos;t carry our name on the front.
            </p>
            <p>
              Sanux is the steady hand behind them. Our job is to pick problems worth solving, build the product, put it in
              people&apos;s hands, and keep it alive. The products bring the colour. We keep the lights on.
            </p>
          </div>
        </div>
      </section>

      <section className="container section" aria-labelledby="sectors-title">
        <div className={styles.split}>
          <div>
            <h2 id="sectors-title" className="section-title">
              More than one sector
            </h2>
            <p className={styles.aside}>
              We don&apos;t specialise in an industry. We specialise in getting a product from an idea to something people
              use.
            </p>
          </div>
          <ul className={styles.sectors} role="list">
            {sectors.map((s) => {
              const inSector = products.filter((p) => p.sector === s.slug);
              return (
                <li key={s.slug}>
                  <h3 className={styles.sectorName}>{s.name}</h3>
                  <p className={styles.sectorText}>{s.description}</p>
                  {inSector.length > 0 ? (
                    <ul className={styles.sectorProducts} role="list">
                      {inSector.map((p) => (
                        <li key={p.slug}>
                          <Link href={`/products/${p.slug}`}>{p.name}</Link> <StatusBadge status={p.status} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="meta">Exploring. Nothing to use yet.</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="container section" aria-labelledby="how-title">
        <div className={styles.split}>
          <h2 id="how-title" className="section-title">
            How we work
          </h2>
          <ol className={styles.principles}>
            <li>
              <h3>Products first</h3>
              <p>Each product is built and run as a product people use, not shown as a case study.</p>
            </li>
            <li>
              <h3>Honest status</h3>
              <p>
                Live, beta, coming soon or building. We say which, and we never dress up an idea as a product you can use.
              </p>
            </li>
            <li>
              <h3>Small and focused</h3>
              <p>
                We are a small team and we don&apos;t pretend otherwise. You talk to the people who build the thing.
              </p>
            </li>
            <li>
              <h3>Built to last</h3>
              <p>We keep what we ship running. A product that stops working stops being a product.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="container section" aria-labelledby="next-title">
        <div className={styles.split}>
          <h2 id="next-title" className="section-title">
            Talk to us
          </h2>
          <div className={styles.paths}>
            <p>
              <Link href="/build">Want something built?</Link> Start with a package or a brief.
            </p>
            <p>
              <Link href="/products">Want to use one of our products?</Link> Each one links out to its own site.
            </p>
            <p>
              <Link href="/contact">Partnerships, press or anything else?</Link> Write to {site.contactEmail}.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
