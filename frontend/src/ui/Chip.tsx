import type { ButtonHTMLAttributes, Ref } from "react";
import styles from "./Chip.module.css";

export type ChipSize = "md" | "lg";

export type ChipProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-pressed"
> & {
  /** On or off. Leave it out for a chip that opens something (give it `aria-expanded`). */
  pressed?: boolean;
  /** lg: the big chips of a phone sheet, at least --size-touch tall. */
  size?: ChipSize;
  ref?: Ref<HTMLButtonElement>;
};

/** A Game Filter chip: a toggle with `aria-pressed`, or a chip-shaped menu button. */
export function Chip({
  pressed,
  size = "md",
  className,
  type = "button",
  children,
  ...rest
}: ChipProps) {
  const classes = [
    styles.chip,
    styles[size],
    pressed && styles.on,
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button type={type} className={classes} aria-pressed={pressed} {...rest}>
      {children}
    </button>
  );
}
