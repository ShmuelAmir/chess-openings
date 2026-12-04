import type { ReactNode } from "react";
import styles from "./Switch.module.css";

export type SwitchProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  /**
   * The visible label beside the track. When several switches share it ("Not
   * repertoire"), add what each is for in a VisuallyHidden so the names differ.
   */
  children: ReactNode;
};

/** An on/off toggle: a checkbox with the switch role, accent when on. */
export function Switch({
  checked,
  onChange,
  disabled = false,
  className,
  children,
}: SwitchProps) {
  return (
    <label
      className={[styles.switch, disabled && styles.disabled, className]
        .filter(Boolean)
        .join(" ")}
    >
      <input
        type="checkbox"
        role="switch"
        aria-checked={checked}
        className={styles.input}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={styles.track} aria-hidden="true" />
      <span className={styles.label}>{children}</span>
    </label>
  );
}
