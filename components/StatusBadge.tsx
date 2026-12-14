import type { ProductStatus } from "@/contracts/product";
import { STATUS_META } from "@/services/content/status-meta";

/**
 * Status is shown by a word and a shape, then colour. Colour alone would
 * fail people who can't tell the hues apart (WCAG 1.4.1).
 *   live: filled disc, beta: half disc, coming soon: ring,
 *   building: dashed ring, concept: dotted outline square.
 */
function Glyph({ status }: { status: ProductStatus }) {
  const common = { width: 10, height: 10, viewBox: "0 0 10 10", "aria-hidden": true, focusable: false } as const;
  switch (status) {
    case "live":
      return (
        <svg {...common}>
          <circle cx="5" cy="5" r="4.5" fill="currentColor" />
        </svg>
      );
    case "beta":
      return (
        <svg {...common}>
          <circle cx="5" cy="5" r="4" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <path d="M5 1a4 4 0 0 1 0 8z" fill="currentColor" />
        </svg>
      );
    case "coming-soon":
      return (
        <svg {...common}>
          <circle cx="5" cy="5" r="3.9" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case "building":
      return (
        <svg {...common}>
          <circle cx="5" cy="5" r="3.9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2 1.6" />
        </svg>
      );
    case "concept":
      return (
        <svg {...common}>
          <rect x="1" y="1" width="8" height="8" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="1 1.4" />
        </svg>
      );
  }
}

export function StatusBadge({ status, note, size = "s" }: { status: ProductStatus; note?: string; size?: "s" | "m" }) {
  const meta = STATUS_META[status];
  return (
    <span
      data-status={status}
      title={meta.description}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.45rem",
        fontSize: size === "m" ? "0.9375rem" : "0.8125rem",
        fontWeight: 560,
        lineHeight: 1.2,
        color: `var(--status-${status})`,
        whiteSpace: "nowrap",
      }}
    >
      <Glyph status={status} />
      <span>{meta.label}</span>
      {note ? <span style={{ color: "var(--graphite)", fontWeight: 450 }}>{note}</span> : null}
    </span>
  );
}
