import { useEffect, useState, type ReactNode } from "react";
import styles from "./Tooltip.module.css";

export type TooltipSide = "right" | "top" | "bottom";

export type TooltipProps = {
  /** What the tooltip says. */
  text: string;
  side?: TooltipSide;
  /**
   * The control it labels. Give it its own accessible name holding the same
   * words: the tooltip shows them to sighted users and isn't referenced.
   */
  children: ReactNode;
  className?: string;
};

const SIDE_CLASS: Record<TooltipSide, string | undefined> = {
  right: styles.right,
  top: styles.top,
  bottom: styles.bottom,
};

/**
 * A label shown on hover and on keyboard focus, dismissed with Esc (WCAG
 * 1.4.13). It never takes focus or pointer events.
 */
export function Tooltip({
  text,
  side = "right",
  children,
  className,
}: TooltipProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    // The wrapper only listens for hover and focus moving through it; the
    // child control is what the keyboard and assistive tech reach
    <span
      className={[styles.anchor, className].filter(Boolean).join(" ")}
      onPointerEnter={() => setOpen(true)}
      onPointerLeave={() => setOpen(false)}
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) setOpen(true);
      }}
      onBlur={() => setOpen(false)}
    >
      {children}
      <span
        role="tooltip"
        className={[styles.tip, SIDE_CLASS[side], open && styles.open]
          .filter(Boolean)
          .join(" ")}
      >
        {text}
      </span>
    </span>
  );
}
