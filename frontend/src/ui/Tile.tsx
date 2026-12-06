import type { ReactNode } from "react";
import styles from "./Tile.module.css";

export type TileProps = {
  /** The eyebrow over the value ("Games"). */
  label: string;
  value: ReactNode;
  /** A Pill after the value, such as a score. */
  pill?: ReactNode;
  /** stat: the big number. text: a name, smaller, wrapping. */
  valueSize?: "stat" | "text";
  /** surface: a white card. inset: a cell inside a card. */
  tone?: "surface" | "inset";
  className?: string;
};

/** A label over one value: headline tiles, totals, the Sync 2×2. */
export function Tile({
  label,
  value,
  pill,
  valueSize = "stat",
  tone = "surface",
  className,
}: TileProps) {
  return (
    <div
      className={[styles.tile, styles[tone], className]
        .filter(Boolean)
        .join(" ")}
    >
      <span className={styles.label}>{label}</span>
      <span className={styles.valueRow}>
        <span className={valueSize === "stat" ? styles.stat : styles.text}>
          {value}
        </span>
        {pill}
      </span>
    </div>
  );
}
