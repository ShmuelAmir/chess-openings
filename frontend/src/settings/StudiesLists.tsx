import { useCallback, useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { OwnedStudy } from "../backend/backend";
import { studiesSummary } from "./settingsSummary";
import type { StudiesProps } from "./StudiesCard";
import { StudiesError, StudiesPlaceholder, StudyName } from "./StudiesState";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Icon } from "../ui/Icon";
import { Pill } from "../ui/Pill";
import { VisuallyHidden } from "../ui/VisuallyHidden";
import styles from "./StudiesLists.module.css";

/**
 * Phone: the owned Studies as two lists, In Repertoire and Not repertoire, a
 * button on each row moving it across. Focus follows the moved Study.
 */
export function StudiesLists({ studies, error, onToggle }: StudiesProps) {
  // The Study just moved: its button in the other list takes focus on mount
  const moved = useRef<string | null>(null);
  const move = useCallback(
    (id: string) => {
      moved.current = id;
      onToggle(id);
    },
    [onToggle],
  );
  const summary = studies && studiesSummary(studies);

  return (
    <div className={styles.lists}>
      <p className={styles.intro}>
        Every Study you own on Lichess is in your Repertoire unless you move it
        out. Studies out of the Repertoire never create Recall Gaps.
      </p>
      <StudiesError error={error} />
      <StudiesPlaceholder studies={studies} error={error} />
      {summary && studies.length > 0 && (
        <>
          <StudyList
            title="In Repertoire"
            studies={summary.inRepertoire}
            empty="No Study is in your Repertoire: nothing creates Recall Gaps."
            moved={moved}
            onMove={move}
          />
          <StudyList
            title="Not repertoire"
            studies={summary.notRepertoire}
            empty="None: every Study you own counts."
            moved={moved}
            onMove={move}
            out
          />
        </>
      )}
    </div>
  );
}

function StudyList({
  title,
  studies,
  empty,
  moved,
  onMove,
  out = false,
}: {
  title: string;
  studies: OwnedStudy[];
  empty: string;
  moved: React.RefObject<string | null>;
  onMove: (id: string) => void;
  out?: boolean;
}) {
  return (
    <Card
      as="section"
      aria-label={title}
      state={out ? "dashed" : undefined}
      className={`${styles.list} ${out ? styles.out : ""}`}
    >
      <header className={styles.head}>
        <h2 className={styles.title}>{title}</h2>
        <Pill tone="accent" size="sm">
          {studies.length}
        </Pill>
      </header>
      {studies.length === 0 ? (
        <p className={styles.empty}>{empty}</p>
      ) : (
        <ul className={styles.rows}>
          {studies.map((study) => (
            <li key={study.id} className={styles.row}>
              <StudyName study={study} />
              <Button
                size="sm"
                ref={(button) => {
                  if (button && moved.current === study.id) {
                    moved.current = null;
                    button.focus();
                  }
                }}
                icon={out ? ArrowLeft : undefined}
                onClick={() => onMove(study.id)}
              >
                {out ? "Back to Repertoire" : "Not repertoire"}
                <VisuallyHidden>: {study.opening_name}</VisuallyHidden>
                {!out && <Icon icon={ArrowRight} size={16} />}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
