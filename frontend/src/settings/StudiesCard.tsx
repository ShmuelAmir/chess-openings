import type { NotRepertoireSnapshot } from "./notRepertoire";
import { studiesSummary } from "./settingsSummary";
import { StudiesError, StudiesPlaceholder, StudyName } from "./StudiesState";
import { SettingsCard } from "./SettingsCard";
import { Switch } from "../ui/Switch";
import { VisuallyHidden } from "../ui/VisuallyHidden";
import styles from "./StudiesCard.module.css";

export type StudiesProps = NotRepertoireSnapshot & {
  onToggle: (id: string) => void;
};

/** Desktop and mid-width: every owned Study with its "Not repertoire" switch. */
export function StudiesCard({ studies, error, onToggle }: StudiesProps) {
  return (
    <SettingsCard
      title="Studies"
      aside={
        studies && (
          <span className={styles.count}>{studiesSummary(studies).text}</span>
        )
      }
    >
      <p className={styles.intro}>
        Every Study you own on Lichess is part of your Repertoire. Mark scratch
        or unrelated ones "not repertoire" so they don't create Recall Gaps.
      </p>
      <StudiesError error={error} />
      <StudiesPlaceholder studies={studies} error={error} />
      {studies && studies.length > 0 && (
        <ul className={styles.list}>
          {studies.map((study) => (
            <li
              key={study.id}
              className={`${styles.row} ${study.excluded ? styles.faded : ""}`}
            >
              <StudyName study={study} />
              <Switch
                checked={study.excluded}
                onChange={() => onToggle(study.id)}
              >
                Not repertoire
                <VisuallyHidden>: {study.opening_name}</VisuallyHidden>
              </Switch>
            </li>
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}
