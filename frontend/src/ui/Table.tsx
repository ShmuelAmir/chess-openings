import type { ReactNode } from "react";
import styles from "./Table.module.css";

export type TableProps = {
  /** The table's name for assistive tech; the card's title, usually. */
  label: string;
  /** `<thead>` and `<tbody>`. Cells with `data-numeric` align right in tabular figures. */
  children: ReactNode;
  className?: string;
};

/**
 * A data table: eyebrow headers, hairline row dividers, row hover. It scrolls
 * sideways in its own box when too wide, as on phone; the box takes focus,
 * so a keyboard can scroll it too. The box is a named group, not a region:
 * the card around it is already the landmark with the same name.
 */
export function Table({ label, children, className }: TableProps) {
  return (
    /* oxlint-disable jsx-a11y/no-noninteractive-tabindex, jsx-a11y/prefer-tag-over-role -- a scroll box must take focus to scroll by keyboard; no tag means "named group" */
    <div
      role="group"
      className={[styles.scroll, className].filter(Boolean).join(" ")}
      tabIndex={0}
      aria-label={label}
    >
      {/* oxlint-enable jsx-a11y/no-noninteractive-tabindex, jsx-a11y/prefer-tag-over-role */}
      <table className={styles.table}>{children}</table>
    </div>
  );
}
