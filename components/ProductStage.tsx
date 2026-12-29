import { DeviceFrame, type DeviceProduct } from "./DeviceFrame";
import styles from "./ProductStage.module.css";

/**
 * The home hero's picture: the products on their phones, on the indigo band.
 * Up to three phones, fanned. The middle one is the hero product. A product
 * without a screenshot shows a drawn screen; `pnpm launch:check` flags it.
 */
export function ProductStage({ products }: { products: (DeviceProduct & { slug: string })[] }) {
  const shown = products.slice(0, 3);
  return (
    <div className={styles.stage} data-count={shown.length}>
      <div className={styles.phones}>
        {shown.map((p, i) => (
          <DeviceFrame key={p.slug} product={p} className={styles[`p${i}`]} priority={i === 0} />
        ))}
      </div>
    </div>
  );
}
