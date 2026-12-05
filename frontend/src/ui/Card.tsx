import type { HTMLAttributes } from "react";
import styles from "./Card.module.css";

export type CardPadding = "row" | "panel";
export type CardState = "open" | "faded" | "dashed";

export type CardProps = HTMLAttributes<HTMLElement> & {
  /** The element: a list's rows want "li", a titled panel "section". */
  as?: "div" | "section" | "article" | "li";
  /** row: a gap row's 14px 18px. panel: 16px all round, for panels and settings cards. */
  padding?: CardPadding;
  /**
   * open: the expanded gap's accent border and deeper shadow. faded: a Study
   * marked not repertoire. dashed: a placeholder, no shadow.
   */
  state?: CardState;
};

/** A white, rounded card with inner padding and a soft shadow. */
export function Card({
  as: Element = "div",
  padding = "panel",
  state,
  className,
  children,
  ...rest
}: CardProps) {
  const classes = [
    styles.card,
    styles[padding],
    state && styles[state],
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <Element className={classes} {...rest}>
      {children}
    </Element>
  );
}
