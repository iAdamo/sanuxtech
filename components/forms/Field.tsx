"use client";

import { useEffect, useRef } from "react";
import styles from "./forms.module.css";

type Common = {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  /** Prefix for ids so two forms on one page don't collide. */
  idPrefix: string;
};

function ids(idPrefix: string, name: string) {
  const id = `${idPrefix}-${name}`;
  return { id, hintId: `${id}-hint`, errorId: `${id}-error` };
}

function describedBy(hint: string | undefined, error: string | undefined, hintId: string, errorId: string) {
  return [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
}

function Label({ id, label, required }: { id: string; label: string; required?: boolean }) {
  return (
    <label htmlFor={id} className={styles.label}>
      {label}
      {required ? null : <span className={styles.optional}> (optional)</span>}
    </label>
  );
}

function Messages({ hint, error, hintId, errorId }: { hint?: string; error?: string; hintId: string; errorId: string }) {
  return (
    <>
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      ) : null}
    </>
  );
}

export function TextField({
  type = "text",
  autoComplete,
  inputMode,
  ...p
}: Common & { type?: "text" | "email"; autoComplete?: string; inputMode?: "email" | "text" }) {
  const { id, hintId, errorId } = ids(p.idPrefix, p.name);
  return (
    <div className={styles.field}>
      <Label id={id} label={p.label} required={p.required} />
      <input
        id={id}
        name={p.name}
        type={type}
        required={p.required}
        autoComplete={autoComplete}
        inputMode={inputMode}
        className={styles.input}
        aria-invalid={p.error ? true : undefined}
        aria-describedby={describedBy(p.hint, p.error, hintId, errorId)}
      />
      <Messages hint={p.hint} error={p.error} hintId={hintId} errorId={errorId} />
    </div>
  );
}

export function TextArea({ rows = 6, ...p }: Common & { rows?: number }) {
  const { id, hintId, errorId } = ids(p.idPrefix, p.name);
  return (
    <div className={styles.field}>
      <Label id={id} label={p.label} required={p.required} />
      <textarea
        id={id}
        name={p.name}
        rows={rows}
        required={p.required}
        className={styles.input}
        aria-invalid={p.error ? true : undefined}
        aria-describedby={describedBy(p.hint, p.error, hintId, errorId)}
      />
      <Messages hint={p.hint} error={p.error} hintId={hintId} errorId={errorId} />
    </div>
  );
}

export function SelectField({
  options,
  defaultValue,
  ...p
}: Common & { options: { value: string; label: string }[]; defaultValue?: string }) {
  const { id, hintId, errorId } = ids(p.idPrefix, p.name);
  return (
    <div className={styles.field}>
      <Label id={id} label={p.label} required={p.required} />
      <select
        id={id}
        name={p.name}
        required={p.required}
        defaultValue={defaultValue}
        className={`${styles.input} ${styles.select}`}
        aria-invalid={p.error ? true : undefined}
        aria-describedby={describedBy(p.hint, p.error, hintId, errorId)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Messages hint={p.hint} error={p.error} hintId={hintId} errorId={errorId} />
    </div>
  );
}

/**
 * Honeypot. Hidden from people and from assistive tech; bots that fill
 * every field fill this one too, and the server drops the request.
 */
export function Honeypot({ idPrefix }: { idPrefix: string }) {
  return (
    <div className={styles.honeypot} aria-hidden="true">
      <label htmlFor={`${idPrefix}-website`}>Leave this field empty</label>
      <input id={`${idPrefix}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
    </div>
  );
}

/**
 * Form-level error. The alert region is always in the page and only its text
 * changes, which is what screen readers reliably announce.
 */
export function FormStatus({ error }: { error?: string }) {
  return (
    <p role="alert" className={error ? styles.formError : "visually-hidden"}>
      {error ?? ""}
    </p>
  );
}

/**
 * Shown in place of a form once it has been sent. Takes keyboard focus when
 * it appears, so focus doesn't fall back to the top of the page and screen
 * readers read the confirmation.
 */
export function SentNote({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <p ref={ref} tabIndex={-1} role="status" className={styles.formSuccess}>
      {children}
    </p>
  );
}
