"""The user's result in a game, from White's Chess.com result code. Pure."""

from typing import Literal

GameResult = Literal["win", "loss", "draw", ""]

_DRAW_RESULT_CODES = {
    "agreed",
    "repetition",
    "stalemate",
    "insufficient",
    "50move",
    "timevsinsufficient",
}


def player_result(white_result: str, user_is_white: bool) -> GameResult:
    """Returns "" when the result is unknown."""
    if not white_result:
        return ""
    if white_result in _DRAW_RESULT_CODES:
        return "draw"
    white_won = white_result == "win"
    return "win" if white_won == user_is_white else "loss"
