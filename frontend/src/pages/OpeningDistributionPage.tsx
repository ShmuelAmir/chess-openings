import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useSync } from "../context/SyncContext";
import { errorMessage } from "../errorMessage";
import OpeningDistributionFilterForm from "../components/OpeningDistributionFilterForm";
import OpeningCharts from "../components/OpeningCharts";
import {
  defaultOpeningDistributionFilters,
  loadOpeningDistribution,
  type OpeningDistribution,
  type OpeningDistributionFilters,
} from "../openingDistribution/openingDistribution";

export default function OpeningDistributionPage() {
  const { chessComUsername } = useAuth();
  const { cachedGames } = useSync();

  const [data, setData] = useState<OpeningDistribution | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilters, setActiveFilters] =
    useState<OpeningDistributionFilters | null>(null);

  const loadStats = useCallback(
    async (filters: OpeningDistributionFilters | null = null) => {
      if (!chessComUsername) return;

      setLoading(true);
      setError(null);

      try {
        const shownFilters =
          filters || activeFilters || defaultOpeningDistributionFilters();
        setData(await loadOpeningDistribution(chessComUsername, shownFilters));
        setActiveFilters(shownFilters);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [chessComUsername, activeFilters],
  );

  // Auto-load once, when there are cached games and nothing loaded yet.
  // The ref keeps it to once: a failed load leaves no data, and must not retry.
  const autoLoaded = useRef(false);
  useEffect(() => {
    // cachedGames is null before the first Sync state arrives
    if (autoLoaded.current || !cachedGames || data || loading) return;
    autoLoaded.current = true;
    void loadStats();
  }, [cachedGames, data, loading, loadStats]);

  const handleApplyFilters = (filters: OpeningDistributionFilters) => {
    void loadStats(filters);
  };

  return (
    <>
      {error && <div className="error">{error}</div>}

      <div className="main-layout opening-layout">
        <div className="setup-panel opening-filters">
          <div className="section">
            <h2>Filters</h2>
            <OpeningDistributionFilterForm
              onApply={handleApplyFilters}
              loading={loading}
            />
          </div>
        </div>

        <div className="results-panel opening-results">
          {!cachedGames && (
            <div className="empty-state">
              <p>Sync your Chess.com games first to see opening statistics</p>
            </div>
          )}

          {loading && (
            <div className="section">
              <div className="loading">Fetching opening statistics...</div>
            </div>
          )}

          {!loading && data && (
            <div className="section">
              <OpeningCharts data={data} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
