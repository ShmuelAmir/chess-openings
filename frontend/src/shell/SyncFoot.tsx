import { RefreshCw, TriangleAlert } from "lucide-react";
import { useSync } from "../user/UserContext";
import { Icon } from "../ui/Icon";
import { formatAgo } from "../components/recall/format";
import {
  lastSyncText,
  missingMonths,
  syncWarning,
  type SyncWarning,
} from "./syncStatus";
import styles from "./SyncFoot.module.css";

export type ShellSync = {
  warning: SyncWarning | null;
  /** "Last Sync 5 min ago", "Syncing…", or "Not synced yet". */
  lastSync: string;
  /** The chip's short form: "5 min ago", "Syncing…", or "Never synced". */
  lastSyncShort: string;
  syncing: boolean;
  /** Chess.com months a Partial Sync couldn't fetch, if it says. */
  missingMonths: number | null;
  /** Sync now, or Retry after a warning. */
  startSync: () => void;
};

/** The Sync state as every layout's navigation shows it. */
export function useShellSync(): ShellSync {
  const { syncStatus, syncing, syncError, syncResult, startSync } = useSync();
  const snapshot = {
    status: syncStatus,
    syncing,
    error: syncError,
    result: syncResult,
  };
  return {
    warning: syncWarning(snapshot),
    lastSync: lastSyncText(snapshot),
    lastSyncShort: syncing
      ? "Syncing…"
      : syncStatus?.last_synced_at
        ? formatAgo(syncStatus.last_synced_at)
        : "Never synced",
    syncing,
    missingMonths: missingMonths(snapshot),
    startSync,
  };
}

/** The sidebar's Sync line: Last Sync and Sync now, or a warning with Retry. */
export function SyncFoot() {
  const { warning, lastSync, syncing, startSync } = useShellSync();

  if (warning) {
    return (
      <div className={styles.warning}>
        <p className={styles.warningLine}>
          <Icon icon={TriangleAlert} size={16} />
          <span className={styles.warningLabel}>{warning.label}</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            className={styles.retry}
            aria-label={`Retry Sync (${warning.label})`}
            onClick={startSync}
          >
            Retry
          </button>
        </p>
        <p className={styles.detail} title={warning.detail}>
          {warning.detail}
        </p>
      </div>
    );
  }

  return (
    <div className={styles.foot}>
      <span className={styles.last} aria-live="polite">
        {lastSync}
      </span>
      <button
        type="button"
        className={styles.sync}
        onClick={startSync}
        disabled={syncing}
      >
        <Icon
          icon={RefreshCw}
          size={16}
          className={syncing ? styles.spin : undefined}
        />
        Sync
      </button>
    </div>
  );
}
