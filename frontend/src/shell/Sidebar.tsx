import { Link } from "@tanstack/react-router";
import { useLinked } from "../user/UserContext";
import { AccountMenu } from "./AccountMenu";
import { Logo } from "./Logo";
import { StudiesNav } from "./StudiesNav";
import { SyncFoot } from "./SyncFoot";
import styles from "./Sidebar.module.css";

/** The desktop navigation (≥ 1100px). */
export function Sidebar() {
  const { chessComUsername } = useLinked();
  return (
    <aside className={styles.sidebar}>
      <Logo withName />
      <nav aria-label="Main" className={styles.nav}>
        <ul className={styles.items}>
          <li>
            <Link
              to="/"
              className={styles.item}
              activeProps={{ className: styles.active }}
              activeOptions={{ exact: true, includeSearch: false }}
            >
              Recall
            </Link>
            <div className={styles.studies}>
              <StudiesNav />
            </div>
          </li>
          <li>
            <Link
              to="/openings"
              className={styles.item}
              activeProps={{ className: styles.active }}
            >
              Opening Distribution
            </Link>
          </li>
          <li>
            <Link
              to="/settings"
              className={styles.item}
              activeProps={{ className: styles.active }}
            >
              Settings
            </Link>
          </li>
        </ul>
      </nav>
      <div className={styles.foot}>
        <p className={styles.account}>
          <span className={styles.chesscom} aria-hidden="true">
            ♟
          </span>
          <span className={styles.accountText}>
            <span className={styles.accountName}>{chessComUsername}</span>
            <span className={styles.accountKind}>Chess.com</span>
          </span>
        </p>
        <SyncFoot />
        <AccountMenu placement="up" showName />
      </div>
    </aside>
  );
}
