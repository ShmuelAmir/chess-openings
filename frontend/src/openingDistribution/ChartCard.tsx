import { useId, type ReactNode } from "react";
import { Card } from "../ui/Card";
import styles from "./ChartCard.module.css";

export type ChartCardProps = {
  title: string;
  /** A control in the header, such as the Top 10 | All toggle. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** A titled card holding one chart or the table. */
export function ChartCard({
  title,
  action,
  children,
  className,
}: ChartCardProps) {
  const titleId = useId();
  return (
    <Card
      as="section"
      aria-labelledby={titleId}
      className={[styles.card, className].filter(Boolean).join(" ")}
    >
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </Card>
  );
}
