import Image from "next/image";
import type { Product } from "@/contracts/product";
import { phoneShot } from "@/lib/media";
import styles from "./DeviceFrame.module.css";

export type DeviceProduct = Pick<Product, "name" | "tagline" | "brand" | "media">;

/**
 * A phone showing a product. With a real screenshot in the product's media it
 * shows that. Without one it draws a plain screen in the product's own colours
 * and says it is an illustration, so a drawing never passes for a screenshot.
 */
export function DeviceFrame({ product, className, priority = false }: { product: DeviceProduct; className?: string; priority?: boolean }) {
  const shot = phoneShot(product.media);
  return (
    <figure
      className={`${styles.phone} ${className ?? ""}`}
      style={{ ["--brand" as string]: product.brand.color, ["--on-brand" as string]: product.brand.onColor }}
      data-drawn={shot ? undefined : "true"}
    >
      <div className={styles.screen}>
        {shot ? (
          <Image src={shot.src} alt={shot.alt} fill sizes="(min-width: 60rem) 16rem, 40vw" priority={priority} className={styles.shot} />
        ) : (
          <div className={styles.drawn} role="img" aria-label={`Illustration of the ${product.name} app`}>
            <div className={styles.appBar}>
              <span className={styles.appName}>{product.name}</span>
            </div>
            <div className={styles.appBody}>
              <span className={styles.search} />
              <span className={styles.card} />
              <span className={styles.card} />
              <span className={`${styles.card} ${styles.short}`} />
              <span className={styles.action} />
            </div>
          </div>
        )}
      </div>
    </figure>
  );
}
