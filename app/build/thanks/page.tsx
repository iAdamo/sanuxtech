import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { getRuntimeSite as getSite } from "@/services/content/runtime";
import { buttonClass } from "@/components/button";
import { serverEnv } from "@/services/config/env";
import { referenceKey, verifyReference } from "@/services/payments/reference";

export const metadata: Metadata = {
  title: "Thanks",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ reference?: string | string[]; trxref?: string | string[] }> };

/**
 * Paystack sends the buyer back here. AC-08: this page never says the
 * payment succeeded. Only the signed webhook can confirm that, and the
 * confirmation reaches the buyer by email.
 */
export default async function ThanksPage({ searchParams }: Props) {
  const sp = await searchParams;
  const raw = [sp.reference, sp.trxref].flat().find((v) => typeof v === "string");
  // Show only a reference we signed, so a crafted link can't put its own text on this page.
  const key = serverEnv().PAYSTACK_SECRET_KEY;
  const reference = raw && key && verifyReference(raw, referenceKey(key)) ? raw : null;
  const site = getSite();

  return (
    <>
      <PageHeader
        title="Thanks. We're confirming your payment."
        lead="Paystack confirms every payment to us directly. Once it does, we email you to book the kickoff, usually within one working day."
      />
      <div className="container" style={{ paddingBottom: "var(--section)", display: "grid", gap: "1.25rem", justifyItems: "start" }}>
        {reference ? (
          <p>
            Your reference: <strong style={{ overflowWrap: "anywhere" }}>{reference}</strong>
          </p>
        ) : null}
        <p style={{ maxWidth: "56ch" }}>
          Haven&apos;t heard from us by the next working day? Email <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
          {reference ? " with the reference above" : ""} and we&apos;ll sort it out. If you cancelled on the Paystack page,
          nothing was charged.
        </p>
        <Link href="/products" className={buttonClass("secondary")}>
          See what else we make
        </Link>
      </div>
    </>
  );
}
