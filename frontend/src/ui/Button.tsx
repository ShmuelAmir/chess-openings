import type { ButtonHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { Icon } from "./Icon";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** One primary per screen: the next action (docs/design/visual-language.md). */
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** A lucide-react icon before the label. */
  icon?: LucideIcon;
};

/** A pill button. `type` defaults to "button", not the browser's "submit". */
export function Button({
  variant = "secondary",
  size = "md",
  fullWidth = false,
  icon,
  className,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  const classes = [
    styles.button,
    styles[variant],
    styles[size],
    fullWidth && styles.fullWidth,
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button type={type} className={classes} {...rest}>
      {icon && <Icon icon={icon} size={size === "lg" ? 20 : 16} />}
      {children}
    </button>
  );
}
