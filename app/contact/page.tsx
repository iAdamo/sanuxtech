import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { ContactForm } from "@/components/ContactForm";
import { getShippableProducts, getSite } from "@/services/content";
import { productUrl } from "@/services/content/status";
import { OutboundLink } from "@/components/OutboundLink";
import styles from "./contact.module.css";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Sanux about partnerships, press, or anything else.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const site = getSite();
  const products = getShippableProducts().filter((p) => p.domain && (p.status === "live" || p.status === "beta"));
  return (
    <>
      <PageHeader title="Contact" lead="Partnerships, press, working with us, or a question we haven't thought of." />
      <div className={`container ${styles.layout}`}>
        <section aria-label="Message form">
          <ContactForm />
        </section>
        <aside className={styles.aside} aria-label="Other ways to reach us">
          <div>
            <h2 className={styles.heading}>Email</h2>
            <p>
              <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
            </p>
          </div>
          <div>
            <h2 className={styles.heading}>Want something built?</h2>
            <p>
              <Link href="/build#brief">Send a project brief</Link> instead. It asks the questions we would ask anyway.
            </p>
          </div>
          {products.length > 0 ? (
            <div>
              <h2 className={styles.heading}>Using one of our products?</h2>
              <p>Each product has its own support on its own site.</p>
              <ul className={styles.list} role="list">
                {products.map((p) => (
                  <li key={p.slug}>
                    <OutboundLink href={productUrl(p.domain!)} product={p.slug}>
                      {p.name}
                    </OutboundLink>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="meta">
            {site.legalName}, {site.location}
          </p>
        </aside>
      </div>
    </>
  );
}
