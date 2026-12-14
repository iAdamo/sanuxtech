import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "brand";

export function buttonClass(variant: ButtonVariant = "primary", extra?: string): string {
  return [styles.button, styles[variant], extra].filter(Boolean).join(" ");
}
