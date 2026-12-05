import { Link } from "@tanstack/react-router";
import { Castle } from "lucide-react";
import { emptyRepertoireCause } from "../setup/setupState";
import { useOwnedStudies } from "../setup/useOwnedStudies";
import { EmptyCard } from "../ui/EmptyCard";
import { VisuallyHidden } from "../ui/VisuallyHidden";
import { linkButtonClass } from "../ui/linkButtonClass";
import { useLinked } from "../user/UserContext";

const LICHESS_STUDIES = "https://lichess.org/study/mine/updated";

/**
 * The Recall view's pane when no Study is in the Repertoire: "Your
 * Repertoire is empty", and the way out. None owned → Create a Study on
 * Lichess ↗ (then Sync); every one marked not repertoire → Manage Studies in
 * Settings. Both while the Studies load or if they fail to.
 */
export function EmptyRepertoire() {
  const { lichessBackend } = useLinked();
  const owned = useOwnedStudies(lichessBackend);
  const cause = emptyRepertoireCause(owned);
  const ownedCount = owned.status === "loaded" ? owned.studies.length : 0;

  const create = (
    <a
      className={linkButtonClass({
        variant: cause === "none-owned" ? "primary" : "secondary",
      })}
      href={LICHESS_STUDIES}
      target="_blank"
      rel="noreferrer"
    >
      Create a Study on Lichess ↗
      <VisuallyHidden> (opens in a new tab)</VisuallyHidden>
    </a>
  );
  const manage = (
    <Link
      to="/settings"
      className={linkButtonClass({
        variant: cause === "all-not-repertoire" ? "primary" : "secondary",
      })}
    >
      Manage Studies in Settings
    </Link>
  );

  return (
    <EmptyCard
      icon={Castle}
      title="Your Repertoire is empty"
      actions={
        cause === "none-owned" ? (
          create
        ) : cause === "all-not-repertoire" ? (
          manage
        ) : (
          <>
            {manage}
            {create}
          </>
        )
      }
    >
      {cause === "none-owned" ? (
        <>
          You don't own any Lichess Studies yet. Your Repertoire is built from
          them: one Study per opening, its first chapter's orientation sets the
          colour. Create one, then Sync.
        </>
      ) : cause === "all-not-repertoire" ? (
        <>
          {ownedCount === 1
            ? "Your one Lichess Study is"
            : `All ${ownedCount} of your Lichess Studies are`}{" "}
          marked “not repertoire”, so none of them count.
        </>
      ) : (
        <>No Lichess Study of yours counts toward your Repertoire yet.</>
      )}
    </EmptyCard>
  );
}
