import { ImageResponse } from "next/og";
import { LOGO } from "@/components/logo-paths";

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * One Open Graph card layout for the whole site (PRD section 11).
 * Calm Sanux frame; when a product is shown, a band of its own colour.
 * Uses next/og's built-in font: Satori can't read the variable woff2 the
 * site uses, and shipping a second static font just for cards isn't worth it.
 */
export function ogImage({
  title,
  subtitle,
  footer,
  brand,
}: {
  title: string;
  subtitle?: string;
  footer: string;
  brand?: { color: string; onColor: string; initial: string };
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#ffffff",
          color: "#101218",
          padding: "64px 72px",
          borderTop: brand ? `18px solid ${brand.color}` : "18px solid #1f2c7a",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          {brand ? (
            <div
              style={{
                width: 88,
                height: 88,
                borderRadius: 18,
                background: brand.color,
                color: brand.onColor,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 48,
                fontWeight: 700,
              }}
            >
              {brand.initial}
            </div>
          ) : null}
          <svg width={Math.round((LOGO.width / LOGO.height) * 44)} height={44} viewBox={LOGO.viewBox}>
            <g fill="#101218" transform={`matrix(1 0 0 -1 0 ${LOGO.flipY})`}>
              {LOGO.letters.map((l) => (
                <path key={l.x} transform={`translate(${l.x} 0)`} d={l.d} />
              ))}
            </g>
            <polygon points={LOGO.inkStroke} fill="#101218" />
            <polygon points={LOGO.accentStroke} fill="#1f2c7a" />
          </svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: title.length > 40 ? 64 : 88, fontWeight: 700, letterSpacing: -2, lineHeight: 1.02 }}>{title}</div>
          {subtitle ? <div style={{ fontSize: 34, color: "#535969", lineHeight: 1.3, maxWidth: 940 }}>{subtitle}</div> : null}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#535969" }}>
          <span>{footer}</span>
          <span style={{ color: "#1f2c7a", fontWeight: 700 }}>sanuxtech.com</span>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
