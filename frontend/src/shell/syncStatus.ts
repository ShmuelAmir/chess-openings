import type { SyncState } from "../backend/backend";
import type { SyncSnapshot } from "../sync/syncClient";
import { entries } from "../entries";
import { formatAgo } from "../components/recall/format";

export type SyncWarning = {
  kind: "partial" | "failed";
  /** "Partial Sync" or "Sync failed": the words after the ⚠. */
  label: string;
  /** What failed, for the tooltip and accessible name. */
  detail: string;
};

const SOURCE_NAMES: Record<keyof SyncState["sources"], string> = {
  chess_com: "Chess.com",
  lichess: "Lichess",
};

/**
 * "⚠ Partial Sync" when some source failed, "⚠ Sync failed" when every one
 * did or the request itself failed; none while a Sync runs, which may clear it.
 */
export function syncWarning(snapshot: SyncSnapshot): SyncWarning | null {
  if (snapshot.syncing) return null;
  if (snapshot.error)
    return { kind: "failed", label: "Sync failed", detail: snapshot.error };
  const sources = snapshot.status ? entries(snapshot.status.sources) : [];
  const failed = sources.filter(([, source]) => source.status === "failed");
  if (failed.length === 0) return null;
  const detail = failed
    .map(([key, source]) =>
      source.error
        ? `${SOURCE_NAMES[key]}: ${source.error}`
        : SOURCE_NAMES[key],
    )
    .join(" · ");
  return failed.length === sources.length
    ? { kind: "failed", label: "Sync failed", detail }
    : { kind: "partial", label: "Partial Sync", detail };
}

/** "Syncing…" (or its progress), "Last Sync 5 min ago", or "Not synced yet". */
export function lastSyncText(snapshot: SyncSnapshot): string {
  if (snapshot.syncing) return snapshot.status?.progress ?? "Syncing…";
  const at = snapshot.status?.last_synced_at;
  return at ? `Last Sync ${formatAgo(at)}` : "Not synced yet";
}
