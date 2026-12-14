import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { CheckoutForm } from "@/components/CheckoutForm";
import { BriefForm } from "@/components/BriefForm";
import { DraftNote } from "@/components/DraftNote";
import { getFixedPackages, getPackages, getSite } from "@/services/content";
import { formatUsd } from "@/services/payments/pricing";
import styles from "./build.module.css";

export const metadata: Metadata = {
  title: "Build with Sanux",
  description: "Fixed-scope packages priced in US dollars that you can buy today, or a brief for anything bigger.",
  alternates: { canonical: "/build" },
};

const STEPS = [
  { title: "Pick a package", text: "Each one has a fixed scope and a price in US dollars." },
  { title: "Tell us about it", text: "Your name, an email, and anything we should know. No account needed." },
  { title: "Pay with Paystack", text: "Card or bank transfer on Paystack's secure page." },
  { title: "We confirm it", text: "Paystack tells our server directly that the payment went through." },
  { title: "We start", text: "We email you to book a kickoff and the work begins." },
];

/**
 * Build with Sanux (PRD section 07). AC-06: fixed packages with USD prices
 * and a custom brief. AC-07: guest checkout. AC-09: brief opens an email
 * conversation, no payment.
 */
export default function BuildPage() {
  const packages = getFixedPackages();
  const custom = getPackages().find((p) => p.kind === "custom");
  const site = getSite();
  const anyPlaceholder = packages.some((p) => p.placeholder) || site.pricing.placeholder;

  return (
    <>
      <PageHeader
        title="Build with Sanux"
        lead="We build for clients the way we build our own products: a clear scope, a fixed price, and the people who write the code on the other end of your email."
      >
        {anyPlaceholder ? <DraftNote>packages, prices and the naira rate are placeholders until Q-03 and Q-04 are decided.</DraftNote> : null}
      </PageHeader>

      <section className="container" aria-labelledby="steps-title">
        <h2 id="steps-title" className="visually-hidden">
          How buying a package works
        </h2>
        <ol className={styles.steps}>
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className={styles.stepNo} aria-hidden="true">
                {i + 1}
              </span>
              <h3 className={styles.stepTitle}>{s.title}</h3>
              <p className={styles.stepText}>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container section" aria-labelledby="packages-title">
        <h2 id="packages-title" className="section-title">
          Packages
        </h2>
        <ul className={styles.packages} role="list">
          {packages.map((p) => (
            <li key={p.slug} id={p.slug} className={styles.package}>
              <div className={styles.packageHead}>
                <h3 className={styles.packageName}>{p.name}</h3>
                <p className={styles.price}>
                  {formatUsd(p.priceUsd)}
                  <span className="visually-hidden"> US dollars</span>
                </p>
              </div>
              <p className={styles.summary}>{p.summary}</p>
              <p className="meta">{p.timeline}</p>
              <ul className={styles.deliverables}>
                {p.deliverables.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
              <div className={styles.buy}>
                <CheckoutForm packageSlug={p.slug} packageName={p.name} priceLabel={formatUsd(p.priceUsd)} />
              </div>
            </li>
          ))}
        </ul>
        {/* PRD risk "USD / NGN confusion": say plainly what the payment page will show. */}
        <p className={styles.currencyNote}>
          Prices are in US dollars. Paystack processes the payment in Nigerian naira at a fixed rate we set and review by
          hand, so the Paystack page will show the naira amount.
        </p>
      </section>

      <section className="container section" id="brief" aria-labelledby="brief-title">
        <div className={styles.briefLayout}>
          <div>
            <h2 id="brief-title" className="section-title">
              {custom?.name ?? "Something bigger"}
            </h2>
            <p className={styles.briefLead}>
              {custom?.summary ??
                "For larger or less defined work. Send a brief and we reply by email with questions, then a quote."}
            </p>
            {custom ? (
              <ul className={styles.deliverables}>
                {custom.deliverables.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            ) : null}
          </div>
          <BriefForm />
        </div>
      </section>
    </>
  );
}
