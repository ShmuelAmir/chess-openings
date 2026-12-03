"""One of the user's games, as it crosses the game seam.

The user's side of it (their color and their result) is already decided, so
no reader works it out again from the players' names.
"""

from dataclasses import dataclass
from typing import Optional

import chess

from game_result import GameResult

UnixTime = int


@dataclass(frozen=True)
class Game:
    url: str
    date: Optional[UnixTime]  # when the game ended
    month: tuple[int, int]  # (year, month) of the Chess.com archive it came from
    time_class: str
    rated: bool
    opening_name: str  # the Chess.com opening label; "" when it has none
    moves: tuple[str, ...]
    color: chess.Color  # the user's
    result: GameResult
