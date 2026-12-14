import Link from "next/link";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { NavLinks } from "./NavLinks";
import styles from "./SiteHeader.module.css";

export type NavItem = { href: string; label: string };

export function navItems(labVisible: boolean): NavItem[] {
  return [
    { href: "/products", label: "Products" },
    { href: "/build", label: "Build with Sanux" },
    { href: "/company", label: "Company" },
    ...(labVisible ? [{ href: "/lab", label: "Lab" }] : []),
    { href: "/contact", label: "Contact" },
  ];
}

export function SiteHeader({ labVisible }: { labVisible: boolean }) {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.brand} aria-label="Sanux, home">
          <Logo />
        </Link>
        <nav aria-label="Main" className={styles.nav}>
          <NavLinks items={navItems(labVisible)} />
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
