import { useSyncExternalStore } from "react";
import { useLinked } from "../user/UserContext";
import { useDisposable } from "../useDisposable";
import {
  createNotRepertoire,
  type NotRepertoireStore,
} from "../settings/notRepertoire";
import "../components/recall/recall.css";

/**
 * A new list for each token, so one user's Studies never show for another,
 * and an old token's answers are dropped with its list.
 */
export default function SettingsPage() {
  const { lichessBackend } = useLinked();
  const notRepertoire = useDisposable(
    () => createNotRepertoire({ lichessBackend }),
    [lichessBackend],
  );
  return (
    notRepertoire && <NotRepertoireSettings notRepertoire={notRepertoire} />
  );
}

function NotRepertoireSettings({
  notRepertoire,
}: {
  notRepertoire: NotRepertoireStore;
}) {
  const { studies, error } = useSyncExternalStore(
    notRepertoire.subscribe,
    notRepertoire.getSnapshot,
  );

  return (
    <div className="rv-settings">
      <h2>Settings</h2>
      <div className="rv-rail-title">Studies</div>
      <p className="rv-muted">
        Every study you own on Lichess is part of your Repertoire. Mark scratch
        or unrelated studies as "not repertoire" so they don't create Recall
        Gaps.
      </p>

      {error && <div className="error">{error}</div>}

      {!studies ? (
        !error && <div className="loading">Loading studies...</div>
      ) : studies.length === 0 ? (
        <p className="rv-muted">You don't own any Lichess studies yet.</p>
      ) : (
        <ul className="rv-settings-studies">
          {studies.map((study) => (
            <li key={study.id} className={study.excluded ? "excluded" : ""}>
              <span>
                <span className="rv-title">{study.opening_name}</span>
                {study.name !== study.opening_name && (
                  <span className="rv-muted"> · {study.name}</span>
                )}
              </span>
              <label className="rv-switch">
                <input
                  type="checkbox"
                  checked={study.excluded}
                  onChange={() => notRepertoire.toggle(study.id)}
                />
                <span className="rv-switch-track" />
                Not repertoire
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
