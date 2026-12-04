import { useEffect, useState } from "react";
import type { LichessBackend, OwnedStudy } from "../backend/backend";

/**
 * The Lichess Studies the user owns, loaded once per adapter; null while
 * loading, or if they failed to load (callers then do without).
 */
export function useOwnedStudies(
  lichessBackend: LichessBackend,
): OwnedStudy[] | null {
  const [owned, setOwned] = useState<{
    from: LichessBackend;
    studies: OwnedStudy[];
  } | null>(null);
  useEffect(() => {
    let current = true;
    lichessBackend.notRepertoire().then(
      (studies) => {
        if (current) setOwned({ from: lichessBackend, studies });
      },
      () => {},
    );
    return () => {
      current = false;
    };
  }, [lichessBackend]);
  // A new adapter's Studies aren't these
  return owned?.from === lichessBackend ? owned.studies : null;
}
