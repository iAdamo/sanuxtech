"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

export type PostState =
  | { phase: "idle" }
  | { phase: "sending" }
  | { phase: "error"; message: string; fieldErrors: Record<string, string> }
  | { phase: "done" };

type ApiResult = { ok: true; [k: string]: unknown } | { ok: false; error: string; fieldErrors?: Record<string, string> };

/**
 * POST a form's fields as JSON and keep the result in one state value.
 * The server's zod errors come back per field, so the form shows the same
 * message the contract defines (contracts/api.ts). No client-side copy of
 * the rules to drift out of sync.
 */
export function usePost<T extends Record<string, unknown>>(url: string) {
  const [state, setState] = useState<PostState>({ phase: "idle" });
  const inFlight = useRef(false);

  const send = useCallback(
    async (payload: T): Promise<ApiResult | null> => {
      // Submit buttons stay enabled (disabling the focused button drops keyboard focus),
      // so a second press while sending is ignored here instead.
      if (inFlight.current) return null;
      inFlight.current = true;
      setState({ phase: "sending" });
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        });
        const body = (await res.json().catch(() => null)) as ApiResult | null;
        if (body && body.ok) {
          setState({ phase: "done" });
          return body;
        }
        setState({
          phase: "error",
          message: body && !body.ok ? body.error : "Something went wrong on our side. Try again in a minute.",
          fieldErrors: body && !body.ok ? (body.fieldErrors ?? {}) : {},
        });
        return body;
      } catch {
        setState({
          phase: "error",
          message: "We couldn't reach the server. Check your connection and try again.",
          fieldErrors: {},
        });
        return null;
      } finally {
        inFlight.current = false;
      }
    },
    [url],
  );

  return { state, send, reset: () => setState({ phase: "idle" }) };
}

/** After a failed send, move focus to the first field with an error so it's heard and fixable. */
export function useFocusFirstError(formRef: RefObject<HTMLFormElement | null>, state: PostState) {
  useEffect(() => {
    if (state.phase !== "error") return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state, formRef]);
}

/** Read a <form> into a plain object of strings. */
export function formValues(form: HTMLFormElement): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of new FormData(form).entries()) {
    if (typeof v === "string") out[k] = v;
  }
  return out;
}
