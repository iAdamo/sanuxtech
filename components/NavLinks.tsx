"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "./SiteHeader";
import styles from "./SiteHeader.module.css";

/** Client only to mark the current section with aria-current. */
export function NavLinks({ items, stacked = false }: { items: NavItem[]; stacked?: boolean }) {
  const pathname = usePathname() ?? "/";
  return (
    <ul className={stacked ? `${styles.links} ${styles.stacked}` : styles.links}>
      {items.map((item) => {
        const current = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              className={item.href === "/build" ? `${styles.link} ${styles.build}` : styles.link}
              aria-current={current ? "page" : undefined}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
