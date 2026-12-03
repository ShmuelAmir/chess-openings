"""Walks the user's games through their Repertoire into the Recall view, caching both."""

import asyncio
import logging
import time
from abc import ABC, abstractmethod
from typing import Callable, Optional

from drill_attempts import DrillAttempt
from drill_scheduler import practice_queue
from games import Game, UnixTime
from recall_gaps import (
    GapStatus,
    RecallFilters,
    RecallGap,
    RecallView,
    WalkedGame,
    aggregate,
    last_occurrences,
)
from repertoire import Repertoire
from repertoire_walker import RepertoireWalker

logger = logging.getLogger(__name__)


class RepertoireSource(ABC):
    @abstractmethod
    async def fetch_repertoire(self) -> Repertoire: ...


class GameSource(ABC):
    @abstractmethod
    async def games(self, chess_com_username: str) -> list[Game]: ...


class RepertoireAnalysisPipeline:
    """A study created on Lichess joins the Repertoire at the next rebuild."""

    def __init__(
        self,
        repertoire_source: RepertoireSource,
        game_source: GameSource,
        repertoire_ttl_seconds: int = 3600,
        drill_attempts: Callable[[], list[DrillAttempt]] = list,
        clock: Callable[[], float] = time.time,
    ):
        self.repertoire_source = repertoire_source
        self.game_source = game_source
        self.drill_attempts = drill_attempts
        self.clock = clock
        self.repertoire_ttl_seconds = repertoire_ttl_seconds

        # (repertoire, built at)
        self._repertoire_cache: Optional[tuple[Repertoire, float]] = None
        # Bumped by each rebuild, so a fetch begun before it isn't cached
        self._repertoire_generation = 0
        # (username, the Repertoire it walked, walked games), reused until either changes
        self._walked_cache: Optional[tuple[str, Repertoire, list[WalkedGame]]] = None
        # (generation, started at, task)
        self._inflight: Optional[tuple[int, float, asyncio.Future]] = None

    async def recall_view(
        self,
        username: str,
        filters: RecallFilters,
        now: Optional[UnixTime] = None,
    ) -> RecallView:
        """
        Every game is walked; the filters only decide which ones are shown
        and counted. `now` is where the Miss Rate trend ends.
        """
        repertoire = await self._get_repertoire()
        walked = await self._walk_games(username, repertoire)
        return aggregate(
            walked,
            filters,
            repertoire,
            now=int(self.clock()) if now is None else now,
        )

    async def practice_queue(
        self,
        username: str,
        filters: RecallFilters,
        now: Optional[UnixTime] = None,
    ) -> list[RecallGap]:
        """A Practice session's queue."""
        now = int(self.clock()) if now is None else now
        repertoire = await self._get_repertoire()
        walked = await self._walk_games(username, repertoire)
        view = aggregate(walked, filters, repertoire, now=now)
        queue = practice_queue(
            view.gaps, last_occurrences(walked), self.drill_attempts(), now
        )
        return [queued.gap for queued in queue]

    async def gap_statuses(self, username: str) -> dict[str, GapStatus]:
        """By position key, over every game."""
        view = await self.recall_view(username, RecallFilters())
        return {gap.position_key: gap.status for gap in view.gaps}

    def last_gap_statuses(self, username: str) -> Optional[dict[str, GapStatus]]:
        """
        From the last analysis, or None if there is none for this user. Never
        fetches or walks anything.
        """
        if self._walked_cache is None:
            return None
        cached_username, repertoire, walked = self._walked_cache
        if cached_username != username.lower():
            return None
        view = aggregate(walked, RecallFilters(), repertoire)
        return {gap.position_key: gap.status for gap in view.gaps}

    async def _walk_games(
        self, username: str, repertoire: Repertoire
    ) -> list[WalkedGame]:
        if self._walked_cache is not None:
            cached_username, cached_repertoire, cached_walked = self._walked_cache
            if cached_username == username.lower() and cached_repertoire is repertoire:
                return cached_walked

        games = await self.game_source.games(username)
        walker = RepertoireWalker(repertoire)

        walked = []
        for game in games:
            try:
                moves = list(game.moves)
                walked.append(
                    WalkedGame(
                        url=game.url,
                        date=game.date or 0,
                        time_class=game.time_class,
                        rated=game.rated,
                        result=game.result,
                        moves=moves,
                        color=game.color,
                        record=walker.walk_game(game.color, moves),
                    )
                )
            except Exception as e:
                logger.warning(f"Failed to analyze game {game.url or 'unknown'}: {e}")

        self._walked_cache = (username.lower(), repertoire, walked)
        return walked

    async def refresh_repertoire(self, fresh_within: float = 0) -> bool:
        """
        Rebuilds the Repertoire now (a Sync), keeping the previous one, and its
        analysis, if nothing changed. A build already in flight is joined.

        Skips the rebuild if the cached Repertoire was fetched less than
        `fresh_within` seconds ago. Returns whether the Repertoire changed.
        """
        previous = None
        if self._repertoire_cache is not None:
            previous, fetched_at = self._repertoire_cache
            if self.clock() - fetched_at < fresh_within:
                return False

        generation = self._repertoire_generation
        repertoire, started = await self._fetch_repertoire()
        if generation != self._repertoire_generation:
            # Invalidated while fetching: the next request rebuilds it
            return True

        changed = repertoire != previous
        self._repertoire_cache = (repertoire if changed else previous, started)
        return changed

    def invalidate_games(self):
        self._walked_cache = None

    def invalidate_repertoire(self):
        self._repertoire_cache = None
        self._repertoire_generation += 1

    async def _get_repertoire(self) -> Repertoire:
        now = self.clock()

        if self._repertoire_cache is not None:
            cached_repertoire, cached_time = self._repertoire_cache
            if now - cached_time < self.repertoire_ttl_seconds:
                logger.debug("Using cached repertoire")
                return cached_repertoire

        logger.debug("Fetching fresh repertoire")
        generation = self._repertoire_generation
        repertoire, started = await self._fetch_repertoire()
        if generation == self._repertoire_generation:
            self._repertoire_cache = (repertoire, started)

        return repertoire

    async def _fetch_repertoire(self) -> tuple[Repertoire, float]:
        """
        Joins a fetch already in flight unless the Repertoire was invalidated
        since it began. Returns the Repertoire and when its fetch began.
        """
        generation = self._repertoire_generation
        if self._inflight is not None and self._inflight[0] == generation:
            _, started, task = self._inflight
        else:
            started = self.clock()
            task = asyncio.ensure_future(self.repertoire_source.fetch_repertoire())
            self._inflight = (generation, started, task)

            def done(finished: asyncio.Future):
                if self._inflight is not None and self._inflight[2] is finished:
                    self._inflight = None

            task.add_done_callback(done)

        # Shielded: one caller giving up doesn't cancel the others' fetch
        return await asyncio.shield(task), started
