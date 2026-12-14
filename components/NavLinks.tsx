"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "./SiteHeader";
import styles from "./SiteHeader.module.css";

/** Client only to mark the current section with aria-current. */
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname() ?? "/";
  return (
    <ul className={styles.links}>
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
