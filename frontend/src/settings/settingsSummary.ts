import type { OwnedStudy, SyncSourceStatus } from "../backend/backend";

export type StudiesSummary = {
  inRepertoire: OwnedStudy[];
  notRepertoire: OwnedStudy[];
  /** "N in Repertoire · M not repertoire". */
  text: string;
};

/** The owned Studies split as Settings shows them, each list in order. */
export function studiesSummary(studies: OwnedStudy[]): StudiesSummary {
  const inRepertoire = studies.filter((study) => !study.excluded);
  const notRepertoire = studies.filter((study) => study.excluded);
  return {
    inRepertoire,
    notRepertoire,
    text: `${inRepertoire.length} in Repertoire · ${notRepertoire.length} not repertoire`,
  };
}

export type SourceState = {
  tone: "ok" | "failed" | "never";
  /** The words after the ✓ or ⚠ icon. */
  text: string;
};

/** One source's line in the Sync card. */
export function sourceState(source: SyncSourceStatus | undefined): SourceState {
  if (source?.status === "ok") return { tone: "ok", text: "Up to date" };
  if (source?.status === "failed")
    return { tone: "failed", text: "Failed · retried on the next Sync" };
  return { tone: "never", text: "Not synced yet" };
}
