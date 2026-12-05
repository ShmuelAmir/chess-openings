import type { LucideIcon } from "lucide-react";
import styles from "./Icon.module.css";

export type IconSize = 16 | 20 | 24;

export type IconProps = {
  /** A lucide-react icon: `import { Target } from "lucide-react"`. */
  icon: LucideIcon;
  size?: IconSize;
  /**
   * Only when the icon is the only label (an icon-only control, a status with
   * no text beside it). Without one the icon is hidden from assistive tech.
   */
  label?: string;
  className?: string;
};

const SIZE_CLASS: Record<IconSize, string | undefined> = {
  16: styles.size16,
  20: styles.size20,
  24: styles.size24,
};

/** A lucide-react icon: 1.5px stroke, `currentColor`, 16 · 20 · 24. */
export function Icon({ icon: Glyph, size = 20, label, className }: IconProps) {
  const classes = [styles.icon, SIZE_CLASS[size], className]
    .filter(Boolean)
    .join(" ");
  return label ? (
    // An <svg> is labelled with role="img"; there is no <img> to prefer here
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
    <Glyph className={classes} role="img" aria-label={label} />
  ) : (
    <Glyph className={classes} aria-hidden="true" focusable="false" />
  );
}
