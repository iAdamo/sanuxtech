import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd } from "@/components/JsonLd";
import { THEME_INIT_SCRIPT } from "@/components/theme";
import {
  getRuntimeShippableProducts as getShippableProducts,
  getRuntimeSite as getSite,
  isRuntimeLabVisible as isLabVisible,
} from "@/services/content/runtime";
import { organizationJsonLd } from "@/lib/structured-data";
import { siteUrl } from "@/lib/site-url";
import { joinNames } from "@/lib/list";

// Mona Sans, variable weight (200-900) and width (75-125%). One family for
// everything; the width axis carries the display type (see docs/DESIGN.md).
const mona = localFont({
  src: "../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2",
  weight: "200 900",
  style: "normal",
  display: "swap",
  variable: "--font-mona",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
  adjustFontFallback: "Arial",
});

const site = getSite();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Sanux: a studio that makes products",
    template: "%s | Sanux",
  },
  description: `Sanux Technologies is a product studio in Lagos. We make ${joinNames(getShippableProducts().map((p) => p.name))}, and we build products for clients.`,
  applicationName: site.name,
  openGraph: { type: "website", siteName: site.name, locale: "en_US" },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f6f3" },
    { media: "(prefers-color-scheme: dark)", color: "#101114" },
  ],
};

const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const products = getShippableProducts();
  const labVisible = isLabVisible();
  return (
    <html lang="en" className={mona.variable} data-theme="light" suppressHydrationWarning>
      <head>
        {/* Runs before first paint so dark-mode visitors never see a light flash. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <JsonLd data={organizationJsonLd(site, products)} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteHeader labVisible={labVisible} />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter site={site} products={products} labVisible={labVisible} />
        {plausibleDomain ? (
          <Script defer data-domain={plausibleDomain} src="https://plausible.io/js/script.outbound-links.js" strategy="afterInteractive" />
        ) : null}
      </body>
    </html>
  );
}
