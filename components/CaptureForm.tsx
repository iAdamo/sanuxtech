"use client";

import { useId, useRef } from "react";
import { track } from "@/services/analytics/track";
import { FormStatus, Honeypot, SentNote, TextField } from "./forms/Field";
import { formValues, useFocusFirstError, usePost } from "./forms/usePost";
import { buttonClass } from "./button";
import styles from "./forms/forms.module.css";

/**
 * "Join the waitlist" (coming soon) and "Follow progress" (building).
 * One email field, sent to /api/contact. AC-04.
 */
export function CaptureForm({
  product,
  productName,
  intent,
  label,
}: {
  product: string;
  productName: string;
  intent: "waitlist" | "updates";
  label: string;
}) {
  const idPrefix = useId().replace(/:/g, "");
  const { state, send } = usePost("/api/contact");
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = formValues(e.currentTarget);
    const res = await send({ kind: intent, product, email: values.email ?? "", website: values.website });
    if (res?.ok) track("Waitlist joined", { product, intent });
  }

  if (state.phase === "done") {
    return (
      <SentNote>
        {intent === "waitlist"
          ? `You're on the ${productName} waitlist. We'll email you when it opens.`
          : `Done. We'll email you when there's ${productName} news worth sharing.`}
      </SentNote>
    );
  }

  const fieldErrors = state.phase === "error" ? state.fieldErrors : {};
  return (
    <form ref={formRef} className={styles.inline} onSubmit={onSubmit} noValidate aria-label={`${label}: ${productName}`}>
      <TextField
        idPrefix={idPrefix}
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        inputMode="email"
        required
        error={fieldErrors.email}
      />
      <Honeypot idPrefix={idPrefix} />
      <button type="submit" className={buttonClass("brand")} aria-disabled={state.phase === "sending"}>
        {state.phase === "sending" ? "Sending" : label}
      </button>
      <div style={{ flexBasis: "100%" }}>
        <FormStatus error={state.phase === "error" ? state.message : undefined} />
        <p className="meta" style={{ marginTop: "0.5rem" }}>
          One email when there is news. Nothing else, and you can reply to stop.
        </p>
      </div>
    </form>
  );
}
