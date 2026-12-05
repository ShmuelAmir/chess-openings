import { VisuallyHidden } from "../ui/VisuallyHidden";
import styles from "./Logo.module.css";

/** The logo mark, with the app's name beside it in the sidebar. */
export function Logo({ withName = false }: { withName?: boolean }) {
  return (
    <p className={styles.logo}>
      <span className={styles.mark} aria-hidden="true">
        ♞
      </span>
      {withName ? (
        <span className={styles.name}>Opening Analyzer</span>
      ) : (
        <VisuallyHidden>Opening Analyzer</VisuallyHidden>
      )}
    </p>
  );
}
