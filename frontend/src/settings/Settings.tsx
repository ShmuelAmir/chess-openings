import { useSyncExternalStore } from "react";
import { useMediaQuery } from "../shell/useMediaQuery";
import { PHONE_QUERY } from "../tokens";
import { AccountsCard } from "./AccountsCard";
import type { NotRepertoireStore } from "./notRepertoire";
import { SettingsSections } from "./SettingsSections";
import { StudiesCard } from "./StudiesCard";
import { SyncCard } from "./SyncCard";
import styles from "./Settings.module.css";

/** The 1000px pane step, as in Settings.module.css: Accounts and Sync move on top. */
const NARROW_PANE_QUERY = "(max-width: 999.98px)";

/**
 * The Settings page: Studies, Accounts and Sync as a grid of cards, or on
 * phone one section at a time.
 */
export function Settings({
  notRepertoire,
}: {
  notRepertoire: NotRepertoireStore;
}) {
  const snapshot = useSyncExternalStore(
    notRepertoire.subscribe,
    notRepertoire.getSnapshot,
  );
  const phone = useMediaQuery(PHONE_QUERY);
  // The DOM follows the drawn order, so Tab does too
  const sideFirst = useMediaQuery(NARROW_PANE_QUERY);
  const studies = { ...snapshot, onToggle: notRepertoire.toggle };
  const side = (
    <div className={styles.side}>
      <AccountsCard />
      <SyncCard />
    </div>
  );

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Settings</h1>
      {phone ? (
        <SettingsSections {...studies} />
      ) : (
        <div className={styles.grid}>
          {sideFirst && side}
          <div className={styles.studies}>
            <StudiesCard {...studies} />
          </div>
          {!sideFirst && side}
        </div>
      )}
    </div>
  );
}
