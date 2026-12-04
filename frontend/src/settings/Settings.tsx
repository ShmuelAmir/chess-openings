import { useSyncExternalStore } from "react";
import { useMediaQuery } from "../shell/useMediaQuery";
import { PHONE_QUERY } from "../tokens";
import { AccountsCard } from "./AccountsCard";
import type { NotRepertoireStore } from "./notRepertoire";
import { SettingsSections } from "./SettingsSections";
import { StudiesCard } from "./StudiesCard";
import { SyncCard } from "./SyncCard";
import styles from "./Settings.module.css";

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
  const studies = { ...snapshot, onToggle: notRepertoire.toggle };

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Settings</h1>
      {phone ? (
        <SettingsSections {...studies} />
      ) : (
        <div className={styles.grid}>
          <div className={styles.studies}>
            <StudiesCard {...studies} />
          </div>
          <div className={styles.side}>
            <AccountsCard />
            <SyncCard />
          </div>
        </div>
      )}
    </div>
  );
}
