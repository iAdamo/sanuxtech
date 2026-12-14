import type { Product } from "@/contracts/product";
import { StatusBadge } from "./StatusBadge";
import styles from "./ExploringStrip.module.css";

/**
 * Concepts live here and only here (AC-05, PRD section 06): no page, no
 * card in the grid, no call to action. A quiet line saying what we're
 * thinking about, clearly marked as an idea.
 */
export function ExploringStrip({ concepts }: { concepts: Product[] }) {
  if (concepts.length === 0) return null;
  return (
    <aside className={styles.strip} aria-labelledby="exploring-title">
      <h2 id="exploring-title" className={styles.title}>
        What we&apos;re exploring
      </h2>
      <ul className={styles.list} role="list">
        {concepts.map((c) => (
          <li key={c.slug} className={styles.item}>
            <span className={styles.name}>{c.name}</span>
            <span className={styles.tagline}>{c.tagline}</span>
            <StatusBadge status="concept" />
          </li>
        ))}
      </ul>
      <p className="meta">Ideas, not products. They get a page when they have something you can use.</p>
    </aside>
  );
}
