"use client";

import { track } from "@/services/analytics/track";

/**
 * A link out to a product's own domain. Records "Product click-through"
 * (success metric M-02) and opens in the same tab: the visitor is leaving
 * on purpose, and a new tab would break the back button for them.
 */
export function OutboundLink({
  href,
  product,
  className,
  children,
}: {
  href: string;
  product: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a href={href} className={className} rel="noopener" onClick={() => track("Product click-through", { product })}>
      {children}
    </a>
  );
}
