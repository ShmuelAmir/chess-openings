import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Icon } from "./Icon";
import styles from "./Banner.module.css";

export type BannerTone = "notice" | "warning" | "info";

export type BannerProps = {
  tone?: BannerTone;
  /** Shows a Dismiss button. */
  onDismiss?: () => void;
  /** Extra controls before Dismiss, such as Retry. */
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** A one-line strip in the page: "Since last Sync: …", a load warning. */
export function Banner({
  tone = "notice",
  onDismiss,
  actions,
  className,
  children,
}: BannerProps) {
  return (
    <div
      className={[styles.banner, styles[tone], className]
        .filter(Boolean)
        .join(" ")}
    >
      <div className={styles.text}>{children}</div>
      {actions}
      {onDismiss && (
        <button type="button" className={styles.dismiss} onClick={onDismiss}>
          <Icon icon={X} size={16} />
          Dismiss
        </button>
      )}
    </div>
  );
}
