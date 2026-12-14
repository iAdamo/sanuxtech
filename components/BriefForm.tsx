"use client";

import { useId, useRef } from "react";
import { track } from "@/services/analytics/track";
import { FormStatus, Honeypot, SelectField, SentNote, TextArea, TextField } from "./forms/Field";
import { formValues, useFocusFirstError, usePost } from "./forms/usePost";
import { buttonClass } from "./button";
import styles from "./forms/forms.module.css";

const BUDGETS = [
  { value: "not-sure", label: "Not sure yet" },
  { value: "under-5k", label: "Under $5k" },
  { value: "5k-15k", label: "$5k to $15k" },
  { value: "15k-50k", label: "$15k to $50k" },
  { value: "over-50k", label: "Over $50k" },
];

const TIMELINES = [
  { value: "flexible", label: "Flexible" },
  { value: "asap", label: "As soon as possible" },
  { value: "1-3-months", label: "1 to 3 months" },
  { value: "3-6-months", label: "3 to 6 months" },
];

/**
 * Custom engagement brief (AC-09). Sends an email to Sanux with Reply-To
 * set to the client, which is where the conversation starts. No payment.
 */
export function BriefForm() {
  const idPrefix = useId().replace(/:/g, "");
  const { state, send } = usePost("/api/contact");
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await send({ kind: "brief", ...formValues(e.currentTarget) });
    if (res?.ok) track("Brief sent");
  }

  if (state.phase === "done") {
    return (
      <SentNote>Brief sent. We&apos;ll reply by email with questions or a quote, usually within two working days. Nothing has been charged.</SentNote>
    );
  }

  const fe = state.phase === "error" ? state.fieldErrors : {};
  return (
    <form ref={formRef} className={styles.form} onSubmit={onSubmit} noValidate aria-label="Project brief">
      <div className={styles.row}>
        <TextField idPrefix={idPrefix} name="name" label="Name" autoComplete="name" required error={fe.name} />
        <TextField
          idPrefix={idPrefix}
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          inputMode="email"
          required
          error={fe.email}
        />
      </div>
      <TextField idPrefix={idPrefix} name="company" label="Company" autoComplete="organization" error={fe.company} />
      <div className={styles.row}>
        <SelectField idPrefix={idPrefix} name="budget" label="Budget" options={BUDGETS} required error={fe.budget} />
        <SelectField idPrefix={idPrefix} name="timeline" label="Timeline" options={TIMELINES} required error={fe.timeline} />
      </div>
      <TextArea
        idPrefix={idPrefix}
        name="brief"
        label="What do you want built?"
        hint="Who it's for, what it has to do, and anything that already exists. A few sentences is enough to start."
        rows={8}
        required
        error={fe.brief}
      />
      <Honeypot idPrefix={idPrefix} />
      <FormStatus error={state.phase === "error" ? state.message : undefined} />
      <div className={styles.actions}>
        <button type="submit" className={buttonClass("primary")} aria-disabled={state.phase === "sending"}>
          {state.phase === "sending" ? "Sending" : "Send brief"}
        </button>
        <p className="meta">No payment. We reply by email.</p>
      </div>
    </form>
  );
}
