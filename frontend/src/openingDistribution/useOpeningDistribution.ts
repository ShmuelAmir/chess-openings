import { useEffect, useMemo, useState } from "react";
import type {
  OpeningDistribution,
  OpeningDistributionFilters,
} from "../backend/backend";
import { errorMessage } from "../errorMessage";
import { useSync } from "../user/UserContext";
import {
  filtersProblem,
  toOpeningDistributionFilters,
  type DistributionFilters,
} from "./gameFilters";

export type OpeningDistributionLoad = {
  /** The last distribution that loaded; kept, dimmed, while the next loads. */
  data: OpeningDistribution | null;
  loading: boolean;
  error: string | null;
  /** What to fix in the filters before anything loads. */
  problem: string | null;
  /** False until a Sync has cached games: there is nothing to load yet. */
  hasGames: boolean;
};

/** One load: the API's filters and the cached games they ran over. */
type Request = { filters: OpeningDistributionFilters; cachedGames: number };

type Settled = {
  request: Request | null;
  data: OpeningDistribution | null;
  error: string | null;
};

/**
 * Loads the Opening Distribution for the filters each time they change (or a
 * Sync changes the cached games), dropping a reply that a newer load has
 * overtaken. It is loading while the latest request hasn't settled.
 */
export function useOpeningDistribution(
  filters: DistributionFilters,
): OpeningDistributionLoad {
  const { backend, cachedGames } = useSync();
  const problem = filtersProblem(filters);
  // Fixed per filters, so a re-render doesn't move "the last week" and reload
  const request = useMemo<Request | null>(
    () =>
      problem || !cachedGames
        ? null
        : { filters: toOpeningDistributionFilters(filters), cachedGames },
    [filters, problem, cachedGames],
  );
  const [settled, setSettled] = useState<Settled>({
    request: null,
    data: null,
    error: null,
  });

  useEffect(() => {
    if (!request) return;
    let current = true;
    backend.loadOpeningDistribution(request.filters).then(
      (data) => {
        if (current) setSettled({ request, data, error: null });
      },
      (err: unknown) => {
        if (current)
          setSettled((last) => ({
            request,
            data: last.data,
            error: errorMessage(err),
          }));
      },
    );
    return () => {
      current = false;
    };
  }, [backend, request]);

  const latest = request !== null && settled.request === request;
  return {
    data: settled.data,
    loading: request !== null && !latest,
    error: latest ? settled.error : null,
    problem,
    hasGames: Boolean(cachedGames),
  };
}
