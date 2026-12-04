import { useState } from "react";
import { SegmentedControl } from "../ui/SegmentedControl";
import { AccountsCard } from "./AccountsCard";
import type { StudiesProps } from "./StudiesCard";
import { StudiesLists } from "./StudiesLists";
import { SyncCard } from "./SyncCard";
import styles from "./SettingsSections.module.css";

type Section = "studies" | "accounts" | "sync";

const SECTIONS = [
  { value: "studies", label: "Studies" },
  { value: "accounts", label: "Accounts" },
  { value: "sync", label: "Sync" },
] as const;

/** Phone: one section at a time behind a segmented control, opening on Studies. */
export function SettingsSections(studies: StudiesProps) {
  const [section, setSection] = useState<Section>("studies");
  return (
    <div className={styles.sections}>
      <SegmentedControl
        label="Settings section"
        options={SECTIONS}
        value={section}
        onChange={setSection}
        fullWidth
      />
      {section === "studies" && <StudiesLists {...studies} />}
      {section === "accounts" && <AccountsCard large />}
      {section === "sync" && <SyncCard large />}
    </div>
  );
}
