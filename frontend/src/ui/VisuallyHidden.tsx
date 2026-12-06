import type { ReactNode } from "react";
import styles from "./VisuallyHidden.module.css";

/**
 * Text for assistive tech only: the words a badge or icon stands for ("7" →
 * ", 7 Due"), kept in the content so the accessible name still contains the
 * visible label (WCAG 2.5.3).
 */
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className={styles.hidden}>{children}</span>;
}
