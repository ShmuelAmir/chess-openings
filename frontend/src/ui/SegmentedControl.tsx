import { useId, type ReactNode } from "react";
import { VisuallyHidden } from "./VisuallyHidden";
import styles from "./SegmentedControl.module.css";

export type Segment<Value extends string> = {
  value: Value;
  label: ReactNode;
};

export type SegmentedControlProps<Value extends string> = {
  /** The group's name for assistive tech ("Color", "Openings shown"). */
  label: string;
  segments: readonly Segment<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  size?: "sm" | "md";
  className?: string;
};

/**
 * One choice of a few, as radio inputs on a pill track: arrow keys move the
 * choice, Tab leaves the group. The picked segment is raised in white.
 */
export function SegmentedControl<Value extends string>({
  label,
  segments,
  value,
  onChange,
  size = "md",
  className,
}: SegmentedControlProps<Value>) {
  const name = useId();
  return (
    <fieldset
      className={[styles.track, styles[size], className]
        .filter(Boolean)
        .join(" ")}
    >
      <legend>
        <VisuallyHidden>{label}</VisuallyHidden>
      </legend>
      {segments.map((segment) => (
        <label key={segment.value} className={styles.segment}>
          <input
            type="radio"
            className={styles.input}
            name={name}
            value={segment.value}
            checked={segment.value === value}
            onChange={() => onChange(segment.value)}
          />
          <span className={styles.face}>{segment.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
