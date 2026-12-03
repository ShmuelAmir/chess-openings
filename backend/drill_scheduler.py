"""Decides which Recall Gaps are Due. Pure, no I/O."""

from dataclasses import dataclass, field
from typing import Iterable, Mapping, Sequence

from drill_attempts import DrillAttempt
from games import UnixTime
from recall_gaps import RecallGap

DAY = 24 * 60 * 60
INTERVAL_DAYS = (1, 3, 7)  # it stays at the last


@dataclass(frozen=True)
class Schedule:
    due: list[str] = field(default_factory=list)  # position keys, in the given order
    next_due: dict[str, UnixTime] = field(default_factory=dict)


@dataclass(frozen=True)
class QueuedGap:
    gap: RecallGap
    due_at: UnixTime


def practice_queue(
    gaps: Sequence[RecallGap],
    last_occurrences: Mapping[str, UnixTime],
    attempts: Iterable[DrillAttempt],
    now: UnixTime,
) -> list[QueuedGap]:
    """
    A Practice session's queue, in the order of `gaps` (those the Game Filters
    show, ranked). `last_occurrences` is by position key over every game, and
    `attempts` covers every gap.
    """
    open_gaps = [gap for gap in gaps if gap.status == "open"]
    result = schedule(
        {gap.position_key: last_occurrences[gap.position_key] for gap in open_gaps},
        attempts,
        now,
    )
    due = set(result.due)
    return [
        QueuedGap(gap, result.next_due[gap.position_key])
        for gap in open_gaps
        if gap.position_key in due
    ]


def schedule(
    last_occurrences: Mapping[str, UnixTime],
    attempts: Iterable[DrillAttempt],
    now: UnixTime,
) -> Schedule:
    """`last_occurrences`'s order is the order of `due`."""
    by_gap: dict[str, list[DrillAttempt]] = {}
    for attempt in sorted(attempts, key=lambda a: a.at):
        by_gap.setdefault(attempt.gap_position_key, []).append(attempt)

    next_due = {
        key: _next_due(by_gap.get(key, []), occurred)
        for key, occurred in last_occurrences.items()
    }
    return Schedule(
        due=[key for key, at in next_due.items() if at <= now],
        next_due=next_due,
    )


def _next_due(attempts: list[DrillAttempt], last_occurrence: UnixTime) -> UnixTime:
    """`attempts` oldest first. Only those since the latest occurrence count."""
    attempts = [a for a in attempts if a.at >= last_occurrence]
    if not attempts:
        return last_occurrence
    passes = 0
    for attempt in reversed(attempts):
        if not attempt.passed:
            break
        passes += 1
    if passes == 0:
        return attempts[-1].at
    interval = INTERVAL_DAYS[min(passes, len(INTERVAL_DAYS)) - 1]
    return attempts[-1].at + interval * DAY
