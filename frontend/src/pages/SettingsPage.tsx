import { useState, useEffect } from "react";
import type { LichessBackend, OwnedStudy } from "../backend/backend";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../errorMessage";
import "../components/recall/recall.css";

/** Remounted for each Lichess user, so one user's Studies never show for another. */
export default function SettingsPage() {
  const { lichessBackend, lichessUser } = useAuth();
  // The layout shows pages only once connected
  if (!lichessBackend || !lichessUser) return null;
  return (
    <NotRepertoireSettings
      key={lichessUser.id}
      lichessBackend={lichessBackend}
    />
  );
}

type NotRepertoireSettingsProps = {
  lichessBackend: LichessBackend;
};

function NotRepertoireSettings({ lichessBackend }: NotRepertoireSettingsProps) {
  const [studies, setStudies] = useState<OwnedStudy[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Set by the cleanup once the token changes, so the old token's studies
    // don't land after the new one's
    let stale = false;
    lichessBackend.notRepertoire().then(
      (loaded) => {
        if (!stale) setStudies(loaded);
      },
      (err: unknown) => {
        if (!stale) setError(errorMessage(err));
      },
    );
    return () => {
      stale = true;
    };
  }, [lichessBackend]);

  const toggle = async (id: string) => {
    // The switches show only once the studies are loaded
    if (!studies) return;
    const excluded = studies
      .filter((study) => (study.id === id ? !study.excluded : study.excluded))
      .map((study) => study.id);

    setSaving(true);
    setError(null);
    try {
      setStudies(await lichessBackend.setNotRepertoire(excluded));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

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
                  disabled={saving}
                  onChange={() => toggle(study.id)}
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
