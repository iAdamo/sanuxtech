/**
 * Sanux wordmark: the name set wide, with a square mark. The mark is a
 * square cut into four, one quarter filled: one house, several products.
 * Uses currentColor and the accent token, so it follows the theme.
 */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.55rem" }}>
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <rect x="1" y="1" width="22" height="22" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 1v22M1 12h22" stroke="currentColor" strokeWidth="2" />
        <rect x="13" y="13" width="9" height="9" rx="1" fill="var(--accent)" />
      </svg>
      <span
        style={{
          fontSize: "1.1875rem",
          fontWeight: 720,
          fontStretch: "122%",
          letterSpacing: "-0.02em",
          lineHeight: 1,
        }}
      >
        Sanux
      </span>
    </span>
  );
}
