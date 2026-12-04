import { useId } from "react";
import styles from "./SegmentedControl.module.css";

export type Segment<V extends string> = { value: V; label: string };

export type SegmentedControlProps<V extends string> = {
  /** The group's accessible name. */
  label: string;
  segments: readonly Segment<V>[];
  value: V;
  onChange: (value: V) => void;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
};

/**
 * One choice of a few, as radio inputs in a pill track: arrow keys move
 * between segments, as in any radio group.
 */
export function SegmentedControl<V extends string>({
  label,
  segments,
  value,
  onChange,
  size = "md",
  disabled = false,
  className,
}: SegmentedControlProps<V>) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={[styles.track, styles[size], className]
        .filter(Boolean)
        .join(" ")}
    >
      {segments.map((segment) => (
        <label key={segment.value} className={styles.segment}>
          <input
            type="radio"
            className={styles.input}
            name={name}
            value={segment.value}
            checked={segment.value === value}
            disabled={disabled}
            onChange={() => onChange(segment.value)}
          />
          <span className={styles.face}>{segment.label}</span>
        </label>
      ))}
    </div>
  );
}
