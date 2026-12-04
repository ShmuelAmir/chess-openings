import { useId, type ReactNode } from "react";
import { Card } from "../ui/Card";
import styles from "./SettingsCard.module.css";

export type SettingsCardProps = {
  title: string;
  /** Beside the title: a count, or the card's one action. */
  aside?: ReactNode;
  /** Phone's larger version (docs/design/distribution-and-settings.md, Phone). */
  large?: boolean;
  className?: string;
  children: ReactNode;
};

/** A settings card: a section named by its title, with an optional aside. */
export function SettingsCard({
  title,
  aside,
  large = false,
  className,
  children,
}: SettingsCardProps) {
  const titleId = useId();
  return (
    <Card
      as="section"
      aria-labelledby={titleId}
      className={[styles.card, large && styles.large, className]
        .filter(Boolean)
        .join(" ")}
    >
      <header className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {aside}
      </header>
      {children}
    </Card>
  );
}
