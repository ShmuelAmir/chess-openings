import { useLinked } from "../user/UserContext";
import { useDisposable } from "../useDisposable";
import { createNotRepertoire } from "../settings/notRepertoire";
import { Settings } from "../settings/Settings";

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
  return notRepertoire && <Settings notRepertoire={notRepertoire} />;
}
