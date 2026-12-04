import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Icon } from "./Icon";
import styles from "./EmptyCard.module.css";

export type EmptyCardProps = {
  icon: LucideIcon;
  title: string;
  /** The heading level, for the page's outline. */
  headingLevel?: 2 | 3;
  children?: ReactNode;
  /** Buttons or links under the body. */
  actions?: ReactNode;
  /** "error" tints the icon tile with the fail colours. */
  tone?: "neutral" | "error";
  className?: string;
};

/**
 * A centred card for a pane with nothing to show, or that failed to load:
 * an icon tile, a title, a body and its actions.
 */
export function EmptyCard({
  icon,
  title,
  headingLevel = 2,
  children,
  actions,
  tone = "neutral",
  className,
}: EmptyCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <section
      className={[styles.card, className].filter(Boolean).join(" ")}
    >
      <span className={`${styles.tile} ${styles[tone]}`}>
        <Icon icon={icon} size={24} />
      </span>
      <Heading className={styles.title}>{title}</Heading>
      {children && <div className={styles.body}>{children}</div>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </section>
  );
}
