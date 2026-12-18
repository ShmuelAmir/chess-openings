"""Where the one SQLite file every store shares lives."""

import os
from pathlib import Path

DEFAULT_DB_PATH = Path(__file__).parent / "chess_games.db"


def db_path() -> str:
    """`DB_PATH` when set (e.g. a file on the host's volume), else `backend/chess_games.db`."""
    return os.getenv("DB_PATH") or str(DEFAULT_DB_PATH)
