import type { ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  ChartColumn,
  RefreshCw,
  Settings,
  Target,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { Icon } from "../ui/Icon";
import { VisuallyHidden } from "../ui/VisuallyHidden";
import { AccountMenu } from "./AccountMenu";
import { Logo } from "./Logo";
import { StudySwitcher } from "./StudySwitcher";
import { useShellSync } from "./SyncFoot";
import styles from "./PhoneBars.module.css";

/**
 * The phone's top bar: the logo, the Study switcher on the Recall view, the
 * Sync chip ("⚠ Partial · Retry", "⚠ Sync failed · Retry", or the last Sync)
 * and the account menu.
 */
export function PhoneTopBar() {
  const { pathname } = useLocation();
  const { warning, lastSync, lastSyncShort, syncing, startSync } =
    useShellSync();

  return (
    <header className={styles.top}>
      <Logo />
      {pathname === "/" && <StudySwitcher className={styles.switcher} />}
      <span className={styles.grow} />
      {warning ? (
        <button
          type="button"
          className={`${styles.chip} ${styles.warning}`}
          title={warning.detail}
          onClick={startSync}
        >
          <Icon icon={TriangleAlert} size={16} />
          {warning.kind === "partial" ? (
            <>
              Partial<VisuallyHidden> Sync</VisuallyHidden>
            </>
          ) : (
            "Sync failed"
          )}{" "}
          · Retry
        </button>
      ) : (
        <button
          type="button"
          className={styles.chip}
          aria-label={`Sync now. ${lastSync}`}
          disabled={syncing}
          onClick={startSync}
        >
          <Icon
            icon={RefreshCw}
            size={16}
            className={syncing ? styles.spin : undefined}
          />
          {lastSyncShort}
        </button>
      )}
      <AccountMenu placement="down" />
    </header>
  );
}

/** The phone's bottom tabs: Recall, Distribution, Settings. */
export function PhoneTabBar() {
  return (
    <nav aria-label="Main" className={styles.tabs}>
      <Tab to="/" icon={Target} exact>
        Recall
      </Tab>
      <Tab to="/openings" icon={ChartColumn}>
        Distribution
      </Tab>
      <Tab to="/settings" icon={Settings}>
        Settings
      </Tab>
    </nav>
  );
}

function Tab({
  to,
  icon,
  exact = false,
  children,
}: {
  to: "/" | "/openings" | "/settings";
  icon: LucideIcon;
  exact?: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className={styles.tab}
      activeProps={{ className: styles.active }}
      activeOptions={{ exact, includeSearch: false }}
    >
      <Icon icon={icon} size={24} />
      {children}
    </Link>
  );
}
