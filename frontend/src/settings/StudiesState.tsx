import { ExternalLink } from "lucide-react";
import type { OwnedStudy } from "../backend/backend";
import { Icon } from "../ui/Icon";
import styles from "./StudiesState.module.css";

/** Why the load or the last save failed: shown above the list, or alone. */
export function StudiesError({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p className={styles.error} role="alert">
      {error}
    </p>
  );
}

/**
 * What shows in place of the Studies while they load, or when there are none.
 * Null once there is a list to show.
 */
export function StudiesPlaceholder({
  studies,
  error,
}: {
  studies: OwnedStudy[] | null;
  error: string | null;
}) {
  if (!studies) {
    return error ? null : (
      <p className={styles.note}>Loading your Lichess Studies…</p>
    );
  }
  if (studies.length > 0) return null;
  return (
    <p className={styles.note}>
      You don't own any Lichess Studies yet.{" "}
      <a
        className={styles.link}
        href="https://lichess.org/study"
        target="_blank"
        rel="noreferrer"
      >
        Create a Study on Lichess
        <Icon icon={ExternalLink} size={16} label="(opens Lichess)" />
      </a>
    </p>
  );
}

/** The study name under the Opening Name, when it says something more. */
export function StudyName({ study }: { study: OwnedStudy }) {
  return (
    <span className={styles.name}>
      <span className={styles.opening}>{study.opening_name}</span>
      {study.name !== study.opening_name && (
        <span className={styles.studyName}>{study.name}</span>
      )}
    </span>
  );
}
