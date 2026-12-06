import type { CSSProperties } from "react";
import type { TokenRef } from "../tokens";
import styles from "./Meter.module.css";

export type MeterSegment = {
  /** Any non-negative amount; segments take their share of the sum. */
  value: number;
  color: TokenRef;
};

export type MeterProps = {
  segments: readonly MeterSegment[];
  /**
   * The whole bar's reading in words, for a meter with no text beside it.
   * Without one the bar is hidden from assistive tech, so the same numbers
   * must be in visible text next to it.
   */
  label?: string;
  className?: string;
};

/**
 * A pill track filled by one or more segments side by side: Sync progress,
 * the win/draw/loss bar. Colour never carries the reading alone: it is in
 * `label` or in text beside the bar.
 */
export function Meter({ segments, label, className }: MeterProps) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  return (
    // A meter of several parts has no native element; role="img" names it whole
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={[styles.track, className].filter(Boolean).join(" ")}
    >
      {total > 0 &&
        segments.map((s, i) => (
          <span
            key={i}
            className={styles.segment}
            // CSSProperties has no custom properties; these two are read by
            // Meter.module.css
            style={
              {
                "--meter-share": `${(s.value / total) * 100}%`,
                "--meter-color": s.color,
              } as CSSProperties
            }
          />
        ))}
    </div>
  );
}
