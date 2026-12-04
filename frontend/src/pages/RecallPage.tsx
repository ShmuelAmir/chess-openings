import { useState, useSyncExternalStore } from "react";
import { CloudDownload, TriangleAlert } from "lucide-react";
import type { RecallGap } from "../backend/backend";
import { useSync } from "../user/UserContext";
import { useShellSync } from "../shell/SyncFoot";
import type { RecallViewStore } from "../recall/recallView";
import { useRecallView } from "../shell/RecallViewContext";
import { pickedLabel, pickStudy } from "../shell/studyPicks";
import { useMediaQuery } from "../shell/useMediaQuery";
import { PHONE_QUERY } from "../tokens";
import { Banner } from "../ui/Banner";
import { Button } from "../ui/Button";
import { EmptyCard } from "../ui/EmptyCard";
import { GapList, GapListSkeleton, GapTotalsRow } from "../recall/GapList";
import { EmptyRepertoire } from "../recall/EmptyRepertoire";
import { PhoneDock } from "../recall/PhoneDock";
import { RecallHeader, type RecallTab } from "../recall/RecallHeader";
import {
  clearGameFilters,
  practiseSlot,
  sinceSyncText,
} from "../recall/headerState";
import GapDetail from "../components/recall/GapDetail";
import DrillBoard from "../components/recall/DrillBoard";
import PracticeSession from "../components/recall/PracticeSession";
import ProgressPanel from "../components/recall/ProgressPanel";
// The expanded gap, the Progress panel and the session keep their old look
// until their own issues rebuild them
import "../components/recall/recall.css";
import styles from "./RecallPage.module.css";

const BOARD_WIDTH = 306;

/** The recall view is the shell's, so the Studies list in the navigation sets its Study filter. */
export default function RecallPage() {
  const recallView = useRecallView();
  return recallView && <Recall recallView={recallView} />;
}

function Recall({ recallView }: { recallView: RecallViewStore }) {
  const { syncStatus, syncing } = useSync();
  const { missingMonths } = useShellSync();
  const phone = useMediaQuery(PHONE_QUERY);
  const snapshot = useSyncExternalStore(
    recallView.subscribe,
    recallView.getSnapshot,
  );
  const {
    filters,
    view,
    loading,
    error,
    showClosed,
    shownGaps,
    closedCount,
    practice,
    progressOpen,
    due,
    tags,
    sinceSync,
  } = snapshot;
  // Which row is open; none until one is clicked
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const practising = Boolean(practice);
  const slot = practiseSlot({
    gaps: view?.gaps ?? null,
    loading,
    due,
    filters,
    practising,
  });
  const studies = view?.studies ?? [];
  // No Study in the Repertoire: none owned, or every one not repertoire
  const emptyRepertoire = Boolean(view) && studies.length === 0;
  const title = pickedLabel(filters, studies);
  const tab: RecallTab = progressOpen ? "progress" : "gaps";
  const openCount = view?.gaps.filter((g) => g.status === "open").length ?? 0;
  // A drilled gap's row stays open, whoever opened it
  const openKey =
    practice?.kind === "drill" ? practice.gap.position_key : expandedKey;

  const toggleRow = (positionKey: string) => {
    if (positionKey === openKey) {
      setExpandedKey(null);
      if (practice?.kind === "drill") recallView.endPractice();
      return;
    }
    setExpandedKey(positionKey);
    // The store drills its selected gap
    recallView.selectGap(positionKey);
  };

  const detail = (gap: RecallGap) =>
    practice?.kind === "drill" &&
    practice.gap.position_key === gap.position_key ? (
      // The drill hides the gap's details, which would give the answer away
      <section className="rv-detail">
        <DrillBoard
          key={practice.drillNumber}
          gap={practice.gap}
          boardWidth={BOARD_WIDTH}
          saveState={practice.saveState}
          onFinished={recallView.finishDrill}
          onRetrySave={recallView.retrySave}
          onAgain={recallView.drillAgain}
          onClose={recallView.endPractice}
        />
      </section>
    ) : (
      <GapDetail gap={gap} onDrill={recallView.startDrill} />
    );

  const closedToggle = {
    closedCount,
    showClosed,
    onToggleClosed: recallView.toggleClosed,
  };

  function body() {
    if (syncStatus && !syncStatus.cached_games)
      return (
        <EmptyCard icon={CloudDownload} title="No games yet">
          {syncing
            ? (syncStatus.progress ?? "Syncing…")
            : "Sync to fetch your Chess.com games."}
        </EmptyCard>
      );
    if (!view && error)
      return (
        <EmptyCard
          icon={TriangleAlert}
          tone="error"
          title="Couldn't load your Recall Gaps"
          actions={<Button onClick={recallView.retry}>Retry</Button>}
        >
          {error}
        </EmptyCard>
      );
    if (!view) return <GapListSkeleton />;
    if (emptyRepertoire) return <EmptyRepertoire />;

    return (
      <>
        {error && (
          <Banner
            tone="warning"
            className={styles.banner}
            actions={
              <Button size="sm" onClick={recallView.retry}>
                Retry
              </Button>
            }
          >
            {error}
          </Banner>
        )}
        {practice?.kind === "session" ? (
          <PracticeSession
            session={practice}
            onFinished={recallView.finishDrill}
            onRetrySave={recallView.retrySave}
            onNext={recallView.nextDrill}
            onRetryQueue={recallView.retryQueue}
            onEnd={recallView.endPractice}
          />
        ) : tab === "progress" ? (
          <ProgressPanel
            trend={view.totals.trend}
            studyNames={studies
              .filter((study) => filters.studies.includes(study.id))
              .map((study) => study.name)}
            onClose={recallView.closeProgress}
          />
        ) : (
          <>
            {openCount === 0 &&
              (slot.kind === "no-gaps-filtered" ? (
                <GapTotalsRow
                  kind="filtered"
                  onClearFilters={() =>
                    recallView.setFilters(clearGameFilters(filters))
                  }
                  {...closedToggle}
                />
              ) : (
                <GapTotalsRow
                  kind="empty"
                  totals={view.totals}
                  study={filters.studies.length === 1 ? title : null}
                  onShowAllStudies={() =>
                    recallView.setFilters(pickStudy(filters, null))
                  }
                  {...closedToggle}
                />
              ))}
            {shownGaps.length > 0 && (
              <GapList
                gaps={shownGaps}
                tags={tags}
                due={due}
                expandedKey={openKey}
                onToggle={toggleRow}
                detail={detail}
                loading={loading}
              />
            )}
            {openCount > 0 && (
              <GapTotalsRow
                kind="totals"
                totals={view.totals}
                {...closedToggle}
              />
            )}
          </>
        )}
      </>
    );
  }

  return (
    <div className={styles.page}>
      <RecallHeader
        title={title}
        totals={view?.totals ?? null}
        slot={slot}
        onPractise={recallView.startSession}
        filters={filters}
        onFiltersChange={recallView.setFilters}
        practising={practising}
        sinceSync={syncing ? null : sinceSyncText(sinceSync)}
        onDismissSinceSync={recallView.dismissSinceSync}
        tab={tab}
        onTabChange={(next) =>
          next === "progress"
            ? recallView.openProgress()
            : recallView.closeProgress()
        }
        phone={phone}
        emptyRepertoire={emptyRepertoire}
        missingMonths={missingMonths}
      />
      {phone && !emptyRepertoire && (
        <PhoneDock
          slot={slot}
          onPractise={recallView.startSession}
          filters={filters}
          onFiltersChange={recallView.setFilters}
          practising={practising}
        />
      )}
      {body()}
    </div>
  );
}
