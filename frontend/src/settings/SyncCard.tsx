import { CircleCheck, RefreshCw, TriangleAlert } from "lucide-react";
import type { SyncSourceStatus } from "../backend/backend";
import { formatAgo } from "../components/recall/format";
import { useSync } from "../user/UserContext";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { sourceState } from "./settingsSummary";
import { SettingsCard } from "./SettingsCard";
import styles from "./SyncCard.module.css";

/**
 * Sync now, then Last Sync, the games cached and each source's state. The
 * same Sync the navigation runs, so the two always agree.
 */
export function SyncCard({ large = false }: { large?: boolean }) {
  const { syncStatus, syncing, syncError, startSync, cachedGames } = useSync();
  const lastSync = syncing
    ? (syncStatus?.progress ?? "Running…")
    : syncStatus?.last_synced_at
      ? formatAgo(syncStatus.last_synced_at)
      : "Not synced yet";

  const syncNow = (
    <Button
      variant="primary"
      size={large ? "lg" : "md"}
      fullWidth={large}
      icon={RefreshCw}
      disabled={syncing}
      onClick={startSync}
    >
      {syncing ? "Syncing…" : "Sync now"}
    </Button>
  );

  return (
    <SettingsCard title="Sync" large={large} aside={!large && syncNow}>
      <dl className={`${styles.grid} ${large ? styles.large : ""}`}>
        <div className={styles.tile}>
          <dt className={styles.label}>Last Sync</dt>
          <dd className={styles.value} aria-live="polite">
            {lastSync}
          </dd>
        </div>
        <div className={styles.tile}>
          <dt className={styles.label}>Games</dt>
          <dd className={styles.value}>
            {cachedGames?.toLocaleString() ?? "—"}
          </dd>
        </div>
        <Source label="Chess.com" source={syncStatus?.sources.chess_com} />
        <Source label="Lichess" source={syncStatus?.sources.lichess} />
      </dl>
      {large && syncNow}
      {syncError && (
        <p className={styles.error} role="alert">
          {syncError}
        </p>
      )}
      <p className={styles.note}>
        A Sync also runs when you open the app and the last one is stale.
      </p>
    </SettingsCard>
  );
}

const SOURCE_ICON = { ok: CircleCheck, failed: TriangleAlert, never: null };

function Source({
  label,
  source,
}: {
  label: string;
  source: SyncSourceStatus | undefined;
}) {
  const { tone, text } = sourceState(source);
  const icon = SOURCE_ICON[tone];
  return (
    <div className={styles.tile}>
      <dt className={styles.label}>{label}</dt>
      <dd className={`${styles.source} ${styles[tone]}`}>
        {icon && <Icon icon={icon} size={16} />}
        {text}
      </dd>
    </div>
  );
}
