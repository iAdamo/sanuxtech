"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { NavItem } from "./SiteHeader";
import { NavLinks } from "./NavLinks";
import styles from "./SiteHeader.module.css";

/**
 * Phone navigation. A native <details> disclosure, so it opens and closes with
 * no JavaScript at all; the script only adds the niceties: it closes after a
 * link is followed, and Escape closes it and returns focus to the button.
 */
export function MobileMenu({ items }: { items: NavItem[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    ref.current?.removeAttribute("open");
  }, [pathname]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <details ref={ref} className={styles.menu}>
      <summary className={styles.menuButton}>
        <span className={styles.menuIcon} aria-hidden="true" />
        Menu
      </summary>
      <nav aria-label="Main" className={styles.menuPanel}>
        <NavLinks items={items} stacked />
      </nav>
    </details>
  );
}
