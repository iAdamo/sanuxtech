"use client";

import { useId, useRef } from "react";
import { track } from "@/services/analytics/track";
import { FormStatus, Honeypot, SelectField, SentNote, TextArea, TextField } from "./forms/Field";
import { formValues, useFocusFirstError, usePost } from "./forms/usePost";
import { buttonClass } from "./button";
import styles from "./forms/forms.module.css";

const TOPICS = [
  { value: "general", label: "A general question" },
  { value: "partnership", label: "A partnership" },
  { value: "press", label: "Press" },
  { value: "hiring", label: "Working with us" },
];

export function ContactForm() {
  const idPrefix = useId().replace(/:/g, "");
  const { state, send } = usePost("/api/contact");
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await send({ kind: "contact", ...formValues(e.currentTarget) });
    if (res?.ok) track("Contact sent");
  }

  if (state.phase === "done") {
    return <SentNote>Message sent. We reply by email, usually within two working days.</SentNote>;
  }

  const fe = state.phase === "error" ? state.fieldErrors : {};
  return (
    <form ref={formRef} className={styles.form} onSubmit={onSubmit} noValidate aria-label="Contact Sanux">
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
      <SelectField idPrefix={idPrefix} name="topic" label="What's it about?" options={TOPICS} required error={fe.topic} />
      <TextArea idPrefix={idPrefix} name="message" label="Message" required error={fe.message} />
      <Honeypot idPrefix={idPrefix} />
      <FormStatus error={state.phase === "error" ? state.message : undefined} />
      <div className={styles.actions}>
        <button type="submit" className={buttonClass("primary")} aria-disabled={state.phase === "sending"}>
          {state.phase === "sending" ? "Sending" : "Send message"}
        </button>
      </div>
    </form>
  );
}
