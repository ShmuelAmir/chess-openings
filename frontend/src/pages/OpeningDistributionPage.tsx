import { useState, type ReactNode } from "react";
import type { OpeningDistribution } from "../backend/backend";
import { ChartCard } from "../openingDistribution/ChartCard";
import { DistributionFilters } from "../openingDistribution/DistributionFilters";
import { DEFAULT_DISTRIBUTION_FILTERS } from "../openingDistribution/gameFilters";
import { FamiliesDonut } from "../openingDistribution/FamiliesDonut";
import { HeadlineTiles } from "../openingDistribution/HeadlineTiles";
import { MostPlayedChart } from "../openingDistribution/MostPlayedChart";
import { OpeningTable } from "../openingDistribution/OpeningTable";
import { ResultsByOpeningChart } from "../openingDistribution/ResultsByOpeningChart";
import { TopFiveOverTimeChart } from "../openingDistribution/TopFiveOverTimeChart";
import {
  useOpeningDistribution,
  type OpeningDistributionLoad,
} from "../openingDistribution/useOpeningDistribution";
import { useMediaQuery } from "../shell/useMediaQuery";
import { PHONE_QUERY } from "../tokens";
import { Card } from "../ui/Card";
import { SegmentedControl } from "../ui/SegmentedControl";
import { VisuallyHidden } from "../ui/VisuallyHidden";
import styles from "./OpeningDistributionPage.module.css";

/** How many openings the charts and table show before "All N". */
const TOP_N = 10;

type Shown = "top" | "all";

/**
 * The Opening Distribution "Dashboard": Game Filters that apply at once, four
 * headline tiles, four chart cards and "Every opening".
 */
export default function OpeningDistributionPage() {
  const phone = useMediaQuery(PHONE_QUERY);
  const [filters, setFilters] = useState(DEFAULT_DISTRIBUTION_FILTERS);
  const load = useOpeningDistribution(filters);
  const [shown, setShown] = useState<Shown>("top");

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>By Chess.com opening label</span>
        <h1 className={styles.title} data-page-title tabIndex={-1}>
          Opening Distribution
        </h1>
      </header>
      <DistributionFilters
        filters={filters}
        onChange={setFilters}
        phone={phone}
      />
      <Body load={load} shown={shown} setShown={setShown} />
    </div>
  );
}

function Body({
  load,
  shown,
  setShown,
}: {
  load: OpeningDistributionLoad;
  shown: Shown;
  setShown: (shown: Shown) => void;
}) {
  const { data, loading, error, problem, hasGames } = load;

  if (problem) return <Status>{problem}</Status>;
  if (!hasGames)
    return (
      <Status>Sync your Chess.com games first to see your openings.</Status>
    );
  if (error)
    return (
      <Status alert>
        <strong>The Opening Distribution didn't load.</strong> {error}
      </Status>
    );
  if (!data) return <Status>Loading the Opening Distribution…</Status>;
  if (data.total_games === 0)
    return (
      <Status dimmed={loading}>
        <strong>No games in these Game Filters.</strong> Try a longer date range
        or more time controls.
      </Status>
    );

  return (
    <Dashboard
      data={data}
      loading={loading}
      shown={shown}
      setShown={setShown}
    />
  );
}

function Dashboard({
  data,
  loading,
  shown,
  setShown,
}: {
  data: OpeningDistribution;
  loading: boolean;
  shown: Shown;
  setShown: (shown: Shown) => void;
}) {
  const rows =
    shown === "all" ? data.top_openings : data.top_openings.slice(0, TOP_N);
  const toggle = data.top_openings.length > TOP_N && (
    <SegmentedControl
      label="Openings shown"
      size="sm"
      options={[
        { value: "top", label: `Top ${TOP_N}` },
        { value: "all", label: `All ${data.top_openings.length}` },
      ]}
      value={shown}
      onChange={setShown}
    />
  );

  // The two bar charts draw the table's numbers: the text alternative
  const inTable = (
    <VisuallyHidden>
      Each opening's games, wins, draws and losses are in the Every opening
      table below.
    </VisuallyHidden>
  );

  return (
    <div
      className={`${styles.dashboard} ${loading ? styles.loading : ""}`}
      aria-busy={loading}
    >
      <HeadlineTiles data={data} />
      <div className={styles.grid}>
        <ChartCard title="Most played" action={toggle}>
          <MostPlayedChart rows={rows} />
          {inTable}
        </ChartCard>
        <ChartCard title="Results by opening">
          <ResultsByOpeningChart rows={rows} />
          {inTable}
        </ChartCard>
        <ChartCard title="Opening families">
          <FamiliesDonut
            categories={data.categories}
            totalGames={data.total_games}
          />
        </ChartCard>
        <ChartCard title="Top 5 over time">
          {data.trends.length > 0 ? (
            <TopFiveOverTimeChart
              trends={data.trends}
              names={data.top_opening_names}
            />
          ) : (
            <p className={styles.note}>Not enough months for a trend.</p>
          )}
        </ChartCard>
      </div>
      <ChartCard title="Every opening" action={toggle}>
        <OpeningTable rows={rows} />
      </ChartCard>
    </div>
  );
}

function Status({
  alert = false,
  dimmed = false,
  children,
}: {
  alert?: boolean;
  dimmed?: boolean;
  children: ReactNode;
}) {
  return (
    <Card
      className={[
        styles.status,
        alert && styles.alert,
        dimmed && styles.loading,
      ]
        .filter(Boolean)
        .join(" ")}
      role={alert ? "alert" : "status"}
    >
      {children}
    </Card>
  );
}
