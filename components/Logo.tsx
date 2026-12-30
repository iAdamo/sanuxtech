import { LOGO } from "./logo-paths";

/**
 * Sanux wordmark: "sanu" outlined from Funnel Display 800, and an x made of
 * two crossing strokes, one ink and one indigo: the studio and its products.
 * Letters follow currentColor and the stroke follows --accent, so the mark
 * works on light, dark and the indigo band without separate files.
 * Regenerate the outlines with scripts/build-logo.py.
 */
export function Logo({ height = 22, title = "Sanux" }: { height?: number; title?: string }) {
  const width = Math.round((LOGO.width / LOGO.height) * height);
  return (
    <svg
      width={width}
      height={height}
      viewBox={LOGO.viewBox}
      role="img"
      aria-label={title}
      focusable="false"
      style={{ display: "block", overflow: "visible" }}
    >
      <g fill="currentColor" transform={`matrix(1 0 0 -1 0 ${LOGO.flipY})`}>
        {LOGO.letters.map((l) => (
          <path key={l.x} transform={`translate(${l.x} 0)`} d={l.d} />
        ))}
      </g>
      <polygon points={LOGO.inkStroke} fill="currentColor" />
      <polygon points={LOGO.accentStroke} fill="var(--logo-accent, var(--accent))" />
    </svg>
  );
}

/** The x alone, for places too small for the word (favicon, app icon). */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="var(--band, #1f2c7a)" />
      <g strokeWidth="5" strokeLinecap="square">
        <path d="M9 9 L23 23" stroke="#ffffff" />
        <path d="M23 9 L9 23" stroke="#a3b2ff" />
      </g>
    </svg>
  );
}
