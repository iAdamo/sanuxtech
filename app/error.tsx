"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PageHeader } from "@/components/PageHeader";
import { buttonClass } from "@/components/button";

/**
 * Any page that throws lands here instead of the framework's bare error
 * screen. The header and footer stay, so the visitor is never stranded.
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Shows in the Worker logs; the digest ties the visitor's report to the server error.
    console.error("page error", error.digest ?? error.message);
  }, [error]);

  return (
    <>
      <PageHeader
        title="Something broke on our side"
        lead="This page didn't load. Nothing you did caused it. Try again, and if it keeps happening, tell us and we'll fix it."
      />
      <div className="container" style={{ paddingBottom: "var(--section)", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button type="button" className={buttonClass("primary")} onClick={reset}>
          Try again
        </button>
        <Link href="/" className={buttonClass("secondary")}>
          Go to the home page
        </Link>
        <Link href="/contact" className={buttonClass("quiet")}>
          Tell us
        </Link>
      </div>
      {error.digest ? (
        <p className="container meta" style={{ paddingBottom: "var(--section)" }}>
          Reference: {error.digest}
        </p>
      ) : null}
    </>
  );
}
