"""The RepertoireSource and GameSource the app runs on."""

import logging
from typing import Awaitable, Callable, Optional

import chess

from game_cache import GameCache
from game_result import player_result
from games import Game
from lichess import LichessClient
from pipeline import GameSource, RepertoireSource
from repertoire import Repertoire, RepertoireBuilder

logger = logging.getLogger(__name__)


class LichessRepertoireSource(RepertoireSource):
    def __init__(
        self,
        lichess_token: str,
        list_studies: Callable[[], Awaitable[list[dict]]],
        excluded_studies: Callable[[], set[str]],
    ):
        """
        Both callables run on every rebuild: `list_studies` lists the owned
        studies (id, name) afresh, so new ones join the Repertoire, and
        `excluded_studies` gives the ids marked "not repertoire".
        """
        self.lichess_token = lichess_token
        self.list_studies = list_studies
        self.excluded_studies = excluded_studies

    async def fetch_repertoire(self) -> Repertoire:
        builder = RepertoireBuilder()
        excluded = self.excluded_studies()
        studies = [s for s in await self.list_studies() if s["id"] not in excluded]

        async with LichessClient(token=self.lichess_token) as client:
            for study in studies:
                study_id, study_name = study["id"], study["name"]
                try:
                    logger.debug(f"Fetching study {study_id} ({study_name})")
                    pgn, opening_name = await client.get_study_pgn_with_normalized_name(
                        study_id=study_id,
                        study_name=study_name,
                    )

                    builder.add_study(
                        pgn=pgn,
                        opening_name=opening_name,
                        study_name=study_name,
                        study_id=study_id,
                    )
                except Exception as e:
                    logger.error(f"Failed to fetch study {study_id}: {e}")
                    raise

        repertoire = builder.build()
        logger.debug(f"Built repertoire from {len(studies)} studies")
        return repertoire


class CacheGameSource(GameSource):
    def __init__(self, game_cache: Optional[GameCache] = None):
        self.game_cache = game_cache or GameCache()

    async def games(self, chess_com_username: str) -> list[Game]:
        """Newest first."""
        games = [
            _game(row, chess_com_username)
            for row in self.game_cache.get_cached_games(chess_com_username)
        ]
        logger.debug(f"Found {len(games)} cached games for {chess_com_username}")
        return games


def _game(row: dict, username: str) -> Game:
    """The one place the user's color and result are worked out from the players' names."""
    user_is_white = (row.get("white") or "").lower() == username.lower()
    return Game(
        url=row["url"],
        date=row.get("date"),
        month=(row["year"], row["month"]),
        time_class=row.get("time_class") or "",
        rated=bool(row.get("rated")),
        opening_name=row.get("opening_name") or "",
        moves=tuple(row.get("moves") or ()),
        color=chess.WHITE if user_is_white else chess.BLACK,
        result=player_result(row.get("result") or "", user_is_white),
    )
