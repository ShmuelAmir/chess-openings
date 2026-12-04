import { useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  ChartColumn,
  RefreshCw,
  Settings,
  Target,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { Icon } from "../ui/Icon";
import { Tooltip } from "../ui/Tooltip";
import { AccountMenu } from "./AccountMenu";
import { DueBadge } from "./DueBadge";
import { Logo } from "./Logo";
import { useRecallViewSnapshot } from "./RecallViewContext";
import { StudiesFlyout } from "./StudiesFlyout";
import { totalBadge } from "./studyPicks";
import { useShellSync } from "./SyncFoot";
import styles from "./IconRail.module.css";

/** The mid-width navigation (900–1099px): a 72px rail and the Studies flyout. */
export function IconRail() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const snapshot = useRecallViewSnapshot();
  const sync = useShellSync();
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const recallButton = useRef<HTMLButtonElement>(null);

  const onRecall = pathname === "/";
  const due = totalBadge(snapshot?.view?.studies ?? []);
  const recallName = due > 0 ? `Recall, ${due} Due` : "Recall";
  const { warning } = sync;
  const syncName = warning
    ? `Sync: ${warning.label}, ${warning.detail}. Retry`
    : `Sync, ${sync.lastSync}`;
  const syncTip = warning
    ? `⚠ ${warning.label} · ${warning.detail} · Click to retry`
    : sync.lastSync;

  return (
    <aside className={styles.rail}>
      <Logo />
      <nav aria-label="Main">
        <ul className={styles.items}>
          <li>
            <Tooltip
              text={recallName}
              className={flyoutOpen ? styles.quiet : undefined}
            >
              <button
                ref={recallButton}
                type="button"
                className={[styles.item, onRecall && styles.active]
                  .filter(Boolean)
                  .join(" ")}
                aria-current={onRecall ? "page" : undefined}
                aria-expanded={flyoutOpen}
                onClick={() =>
                  onRecall
                    ? setFlyoutOpen(!flyoutOpen)
                    : void navigate({ to: "/" })
                }
              >
                <RailFace icon={Target} label="Recall" />
                <DueBadge count={due} className={styles.badge} />
              </button>
            </Tooltip>
          </li>
          <li>
            <Tooltip text="Opening Distribution">
              <Link
                to="/openings"
                className={styles.item}
                activeProps={{ className: styles.active }}
              >
                <RailFace icon={ChartColumn} label="Openings" />
              </Link>
            </Tooltip>
          </li>
          <li>
            <Tooltip text="Settings">
              <Link
                to="/settings"
                className={styles.item}
                activeProps={{ className: styles.active }}
              >
                <RailFace icon={Settings} label="Settings" />
              </Link>
            </Tooltip>
          </li>
        </ul>
      </nav>
      <div className={styles.foot}>
        <Tooltip text={syncTip}>
          <button
            type="button"
            className={styles.item}
            aria-label={syncName}
            disabled={sync.syncing}
            onClick={sync.startSync}
          >
            <RailFace
              icon={RefreshCw}
              label="Sync"
              iconClass={sync.syncing ? styles.spin : undefined}
            />
            {warning && (
              <span className={styles.warning}>
                <Icon icon={TriangleAlert} size={16} />
              </span>
            )}
          </button>
        </Tooltip>
        <AccountMenu placement="right" />
      </div>
      <StudiesFlyout
        open={flyoutOpen && onRecall}
        onClose={() => setFlyoutOpen(false)}
        anchorRef={recallButton}
      />
    </aside>
  );
}

function RailFace({
  icon,
  label,
  iconClass,
}: {
  icon: LucideIcon;
  label: ReactNode;
  iconClass?: string;
}) {
  return (
    <>
      <Icon icon={icon} size={24} className={iconClass} />
      <span className={styles.label}>{label}</span>
    </>
  );
}
