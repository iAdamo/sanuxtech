/**
 * Browser-side analytics events, privacy-friendly (PRD section 10).
 * Uses Plausible's `window.plausible` when the script is loaded
 * (NEXT_PUBLIC_PLAUSIBLE_DOMAIN set); a no-op otherwise. No cookies.
 *
 * Event names map to the PRD's success metrics:
 *   "Product click-through" -> M-02
 *   "Brief sent", "Checkout started", "Contact sent", "Waitlist joined" -> M-01
 */
type Props = Record<string, string | number | boolean>;

declare global {
  interface Window {
    plausible?: (event: string, options?: { props?: Props }) => void;
  }
}

export type TrackEvent = "Product click-through" | "Brief sent" | "Checkout started" | "Contact sent" | "Waitlist joined";

export function track(event: TrackEvent, props?: Props): void {
  if (typeof window === "undefined") return;
  try {
    window.plausible?.(event, props ? { props } : undefined);
  } catch {
    // Analytics must never break the page.
  }
}
