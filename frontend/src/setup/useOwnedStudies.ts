import { useEffect, useState } from "react";
import type { LichessBackend } from "../backend/backend";
import type { OwnedStudies } from "./setupState";

const LOADING: OwnedStudies = { status: "loading" };

/** The Lichess Studies the user owns, loaded once per adapter. */
export function useOwnedStudies(lichessBackend: LichessBackend): OwnedStudies {
  const [owned, setOwned] = useState<{
    from: LichessBackend;
    owned: OwnedStudies;
  } | null>(null);
  useEffect(() => {
    let current = true;
    lichessBackend.notRepertoire().then(
      (studies) => {
        if (current)
          setOwned({
            from: lichessBackend,
            owned: { status: "loaded", studies },
          });
      },
      () => {
        if (current)
          setOwned({ from: lichessBackend, owned: { status: "failed" } });
      },
    );
    return () => {
      current = false;
    };
  }, [lichessBackend]);
  // A new adapter's Studies aren't these
  return owned?.from === lichessBackend ? owned.owned : LOADING;
}
