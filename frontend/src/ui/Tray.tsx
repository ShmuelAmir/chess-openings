import type { ReactNode } from "react";
import styles from "./Tray.module.css";

export type TrayProps = {
  open: boolean;
  tone: "pass" | "fail";
  /** Read out by the polite live region when the tray opens. */
  announce: string;
  children: ReactNode;
  className?: string;
};

/**
 * A panel that rises from the bottom of the screen, tinted by its tone, with
 * rounded top corners and the dock shadow. Not modal: what is behind it stays
 * usable. Its live region is always in the page, so the announcement is
 * heard when it opens.
 */
export function Tray({ open, tone, announce, children, className }: TrayProps) {
  return (
    <>
      <div className={styles.live} aria-live="polite">
        {open ? announce : ""}
      </div>
      {open && (
        <section
          className={[styles.tray, styles[tone], className]
            .filter(Boolean)
            .join(" ")}
        >
          {children}
        </section>
      )}
    </>
  );
}
