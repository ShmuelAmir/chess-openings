import { useId } from "react";
import { useNavigate, useLocation } from "@tanstack/react-router";
import type { Study } from "../backend/backend";
import { DueBadge } from "./DueBadge";
import { useRecallView, useRecallViewSnapshot } from "./RecallViewContext";
import { isPicked, pickStudy, studyGroups, studyLabel } from "./studyPicks";
import styles from "./StudiesNav.module.css";

export type StudiesNavProps = {
  /** After a pick, which has already set the Study filter. */
  onPicked?: () => void;
  /** Bigger rows for the phone sheet. */
  touch?: boolean;
};

/**
 * The Studies list: All Studies, then the White and Black groups, each row
 * with its badge. Picking a row *is* the Study filter, and from another page
 * it opens the Recall view. Shared by the sidebar, the flyout and the phone
 * sheet. The picked row (else All Studies) carries `data-autofocus`, so a
 * flyout or sheet opens on it.
 */
export function StudiesNav({ onPicked, touch = false }: StudiesNavProps) {
  const store = useRecallView();
  const snapshot = useRecallViewSnapshot();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const id = useId();
  const studies = snapshot?.view?.studies ?? [];
  // The recall view ignores filter changes during practice
  const disabled = !snapshot || Boolean(snapshot.practice);

  const pick = (studyId: string | null) => {
    if (!store || !snapshot) return;
    store.setFilters(pickStudy(snapshot.filters, studyId));
    if (pathname !== "/") void navigate({ to: "/" });
    onPicked?.();
  };

  // A remembered filter of several Studies marks no row: focus All Studies then
  const nonePicked =
    !snapshot ||
    (!isPicked(snapshot.filters, null) &&
      !studies.some((study) => isPicked(snapshot.filters, study.id)));

  const row = (studyId: string | null, label: string, badge: number) => {
    const picked = snapshot ? isPicked(snapshot.filters, studyId) : false;
    const autofocus = picked || (nonePicked && studyId === null);
    return (
      <button
        type="button"
        className={[styles.row, picked && styles.picked]
          .filter(Boolean)
          .join(" ")}
        aria-current={picked ? "true" : undefined}
        data-autofocus={autofocus ? "" : undefined}
        disabled={disabled}
        onClick={() => pick(studyId)}
      >
        <span className={styles.name}>{label}</span>
        <DueBadge count={badge} className={styles.badge} />
      </button>
    );
  };

  // The Repertoire is empty: the Recall view says why
  if (snapshot?.view && studies.length === 0)
    return <p className={styles.none}>No Studies</p>;

  return (
    <ul
      className={[styles.list, touch && styles.touch].filter(Boolean).join(" ")}
      aria-label="Studies"
    >
      <li>{row(null, "All Studies", snapshot?.dueTotal ?? 0)}</li>
      {studyGroups(studies).map((group) => (
        <li key={group.color} className={styles.group}>
          <span className={styles.groupLabel} id={`${id}-${group.color}`}>
            {group.label}
          </span>
          <ul className={styles.list} aria-labelledby={`${id}-${group.color}`}>
            {group.studies.map((study: Study) => (
              <li key={study.id}>
                {row(
                  study.id,
                  studyLabel(study),
                  snapshot?.dueByStudy?.[study.id] ?? 0,
                )}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
