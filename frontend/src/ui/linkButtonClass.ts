import type { ButtonSize, ButtonVariant } from "./Button";
import styles from "./Button.module.css";
import own from "./linkButton.module.css";

/**
 * Button's look for a link: an `<a>` to another site, or a router `Link`.
 * A link that goes somewhere stays a link, so it isn't a Button.
 */
export function linkButtonClass({
  variant = "secondary",
  size = "md",
  fullWidth = false,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
} = {}): string {
  return [
    styles.button,
    styles[variant],
    styles[size],
    fullWidth && styles.fullWidth,
    own.link,
  ]
    .filter(Boolean)
    .join(" ");
}
