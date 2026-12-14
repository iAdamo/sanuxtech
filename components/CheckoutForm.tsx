"use client";

import { useEffect, useId, useRef, useState } from "react";
import { track } from "@/services/analytics/track";
import { FormStatus, Honeypot, TextArea, TextField } from "./forms/Field";
import { formValues, useFocusFirstError, usePost } from "./forms/usePost";
import { buttonClass } from "./button";
import styles from "./forms/forms.module.css";

/**
 * Guest checkout for one fixed-scope package (AC-07). Collapsed to a single
 * button until the visitor chooses the package, then asks for name and
 * email and hands over to Paystack's hosted page.
 *
 * The browser only names the package. Price comes from the server.
 * The browser never confirms payment either: that is the webhook (AC-08).
 */
export function CheckoutForm({ packageSlug, packageName, priceLabel }: { packageSlug: string; packageName: string; priceLabel: string }) {
  const idPrefix = useId().replace(/:/g, "");
  const [open, setOpen] = useState(false);
  const { state, send } = usePost("/api/checkout");
  const [redirecting, setRedirecting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const buyRef = useRef<HTMLButtonElement>(null);
  // Where focus goes after open/close: into the form, or back to the Buy button.
  const focusNext = useRef<"form" | "buy" | null>(null);
  useFocusFirstError(formRef, state);

  useEffect(() => {
    if (focusNext.current === "form") formRef.current?.querySelector<HTMLInputElement>("input:not([tabindex='-1'])")?.focus();
    if (focusNext.current === "buy") buyRef.current?.focus();
    focusNext.current = null;
  }, [open]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await send({ packageSlug, ...formValues(e.currentTarget) });
    // Only ever leave for Paystack's own checkout page (the server checks this too).
    if (res?.ok && typeof res.authorizationUrl === "string" && res.authorizationUrl.startsWith("https://checkout.paystack.com/")) {
      track("Checkout started", { package: packageSlug });
      setRedirecting(true);
      window.location.assign(res.authorizationUrl);
    }
  }

  if (!open) {
    return (
      <button
        ref={buyRef}
        type="button"
        className={buttonClass("primary")}
        onClick={() => {
          focusNext.current = "form";
          setOpen(true);
        }}
      >
        Buy {packageName}
      </button>
    );
  }

  const fe = state.phase === "error" ? state.fieldErrors : {};
  const busy = state.phase === "sending" || redirecting;
  return (
    <form ref={formRef} className={styles.form} onSubmit={onSubmit} noValidate aria-label={`Buy ${packageName}`}>
      <div className={styles.row}>
        <TextField idPrefix={idPrefix} name="name" label="Name" autoComplete="name" required error={fe.name} />
        <TextField
          idPrefix={idPrefix}
          name="email"
          type="email"
          label="Email for the receipt"
          autoComplete="email"
          inputMode="email"
          required
          error={fe.email}
        />
      </div>
      <TextArea
        idPrefix={idPrefix}
        name="brief"
        label="Anything we should know before kickoff?"
        rows={3}
        error={fe.brief}
      />
      <Honeypot idPrefix={idPrefix} />
      <FormStatus error={state.phase === "error" ? state.message : undefined} />
      <div className={styles.actions}>
        <button type="submit" className={buttonClass("primary")} aria-disabled={busy}>
          {redirecting ? "Opening Paystack" : state.phase === "sending" ? "Starting payment" : `Pay ${priceLabel}`}
        </button>
        <button type="button" className={buttonClass("quiet")} onClick={() => {
            if (busy) return;
            focusNext.current = "buy";
            setOpen(false);
          }}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
