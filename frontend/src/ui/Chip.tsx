import type { ButtonHTMLAttributes } from "react";
import styles from "./Chip.module.css";

export type ChipProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "type" | "aria-pressed"
> & {
  /** On: accent tint and border, `aria-pressed="true"`. */
  pressed: boolean;
};

/** A toggle pill: a Game Filter chip such as a time control or "Rated only". */
export function Chip({ pressed, className, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={[styles.chip, className].filter(Boolean).join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
}
