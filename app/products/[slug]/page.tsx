import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandTile } from "@/components/BrandTile";
import { DeviceFrame } from "@/components/DeviceFrame";
import { phoneShot } from "@/lib/media";
import { StatusBadge } from "@/components/StatusBadge";
import { OutboundLink } from "@/components/OutboundLink";
import { CaptureForm } from "@/components/CaptureForm";
import { Mdx } from "@/components/Mdx";
import { JsonLd } from "@/components/JsonLd";
import { DraftNote } from "@/components/DraftNote";
import { ProductFamily, toFamilyItem } from "@/components/ProductFamily";
import { buttonClass } from "@/components/button";
import { getProduct, getSectors, getShippableProducts, getSite } from "@/services/content";
import { ctaFor, STATUS_META } from "@/services/content/status";
import { productJsonLd } from "@/lib/structured-data";
import { siteUrl } from "@/lib/site-url";
import styles from "./product.module.css";

type Props = { params: Promise<{ slug: string }> };

// Every product page is built ahead of time. A slug that isn't a shippable
// product (a concept, a typo) is a 404, never a thin page (AC-05).
export const dynamicParams = false;

export function generateStaticParams() {
  return getShippableProducts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return {};
  return {
    title: product.name,
    description: `${product.tagline} ${STATUS_META[product.status].label}. Made by Sanux.`,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: { title: `${product.name}, made by Sanux`, description: product.tagline, type: "website" },
  };
}

/** AC-03: one template for every product. Hero, what and who, proof, status CTA, made by Sanux. */
export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const cta = ctaFor(product);
  const sector = getSectors().find((s) => s.slug === product.sector);
  const others = getShippableProducts().filter((p) => p.slug !== product.slug);
  const related = [...others.filter((p) => p.sector === product.sector), ...others.filter((p) => p.sector !== product.sector)].slice(0, 3);
  const pageUrl = `${siteUrl()}/products/${product.slug}`;
  // The phone screenshot already shows in the hero, so the proof section gets the rest.
  const shot = phoneShot(product.media);
  const proof = product.media.filter((m) => m !== shot);

  return (
    <article
      className={styles.page}
      style={{ ["--brand" as string]: product.brand.color, ["--on-brand" as string]: product.brand.onColor }}
    >
      <JsonLd data={productJsonLd(product, pageUrl, getSite())} />

      <header className={`container ${styles.hero}`}>
        <div className={styles.heroText}>
          <div className={styles.identity}>
            <BrandTile product={product} size={72} />
            <StatusBadge status={product.status} note={product.statusNote} size="m" />
          </div>
          <h1 className={styles.name} style={{ ["--len" as string]: product.name.length }}>
            {product.name}
          </h1>
          <p className={`lead ${styles.tagline}`}>{product.tagline}</p>

          <div className={styles.cta} id="get">
            {cta?.kind === "external" ? (
              <>
                <OutboundLink href={cta.href} product={product.slug} className={buttonClass("brand")}>
                  {cta.label}
                </OutboundLink>
                {product.domain ? <span className="meta">Opens {product.domain}</span> : null}
              </>
            ) : cta?.kind === "internal" ? (
              <Link href={cta.href} className={buttonClass("brand")}>
                {cta.label}
              </Link>
            ) : cta?.kind === "capture" ? (
              <CaptureForm product={product.slug} productName={product.name} intent={cta.intent} label={cta.label} />
            ) : null}
          </div>

          {product.draftCopy || product.brand.placeholder ? (
            <DraftNote>
              {[product.draftCopy ? "page copy not signed off" : null, product.brand.placeholder ? "brand colour is a placeholder" : null]
                .filter(Boolean)
                .join(", ")}
              .
            </DraftNote>
          ) : null}
        </div>
        {/* The product brings the colour: its phone on a field of its own brand colour. */}
        <div className={styles.stage}>
          <DeviceFrame product={product} priority />
        </div>
      </header>

      <div className={`container ${styles.body}`}>
        <div className="prose">
          <Mdx source={product.body} />
        </div>
        <dl className={styles.facts}>
          <div>
            <dt>Status</dt>
            <dd>{STATUS_META[product.status].description}</dd>
          </div>
          {sector ? (
            <div>
              <dt>Sector</dt>
              <dd>{sector.name}</dd>
            </div>
          ) : null}
          {product.domain ? (
            <div>
              <dt>Home</dt>
              <dd>
                {product.status === "live" || product.status === "beta" ? (
                  <OutboundLink href={`https://${product.domain}`} product={product.slug}>
                    {product.domain}
                  </OutboundLink>
                ) : (
                  product.domain
                )}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>

      {proof.length > 0 ? (
        <section className={`container ${styles.proof}`} aria-label={`${product.name} screenshots`}>
          {proof.map((m) => (
            <figure key={m.src} className={styles.figure}>
              <Image src={m.src} alt={m.alt} width={m.width} height={m.height} sizes="(min-width: 76rem) 76rem, 100vw" />
            </figure>
          ))}
        </section>
      ) : null}

      <footer className={styles.madeBy}>
        <div className="container">
          <p className={styles.madeByLine}>
            {product.name} is made by <Link href="/company">Sanux</Link>, a studio with a family of products.
          </p>
          {related.length > 0 ? (
            <>
              <h2 className={styles.relatedTitle}>More from Sanux</h2>
              <ProductFamily items={related.map(toFamilyItem)} />
            </>
          ) : null}
        </div>
      </footer>
    </article>
  );
}
