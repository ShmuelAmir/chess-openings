"""One Lichess account's Drill Attempts, in SQLite next to the game cache."""

import sqlite3
from pathlib import Path
from typing import NamedTuple, Optional

from games import UnixTime


class DrillAttempt(NamedTuple):
    gap_position_key: str
    at: UnixTime
    passed: bool
    first_miss_position_key: Optional[str]  # None for a pass


class DrillAttemptStore:
    def __init__(self, account: str, db_path: Optional[str] = None):
        """
        The first account to open the store adopts the Drill Attempts stored
        before they had accounts.
        """
        if db_path is None:
            db_path = Path(__file__).parent / "chess_games.db"
        self.db_path = str(db_path)
        self.account = account
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS drill_attempts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    gap_position_key TEXT NOT NULL,
                    at INTEGER NOT NULL,
                    passed INTEGER NOT NULL,
                    first_miss_position_key TEXT,
                    account TEXT
                )
            """)
            columns = [
                row[1] for row in conn.execute("PRAGMA table_info(drill_attempts)")
            ]
            if "account" not in columns:
                conn.execute("ALTER TABLE drill_attempts ADD COLUMN account TEXT")
            conn.execute(
                "UPDATE drill_attempts SET account = ? WHERE account IS NULL",
                (account,),
            )
            conn.commit()

    def record(
        self,
        gap_position_key: str,
        passed: bool,
        first_miss_position_key: Optional[str],
        at: UnixTime,
    ):
        """Raises ValueError for a fail without its first miss, or a pass with one."""
        if passed != (first_miss_position_key is None):
            raise ValueError(
                "A failed Drill Attempt needs its first miss, and a pass has none"
            )
        with sqlite3.connect(self.db_path) as conn:
            conn.execute(
                "INSERT INTO drill_attempts (account, gap_position_key, at, passed, first_miss_position_key)"
                " VALUES (?, ?, ?, ?, ?)",
                (
                    self.account,
                    gap_position_key,
                    at,
                    int(passed),
                    first_miss_position_key,
                ),
            )
            conn.commit()

    def attempts(self) -> list[DrillAttempt]:
        """Oldest first."""
        with sqlite3.connect(self.db_path) as conn:
            rows = conn.execute(
                "SELECT gap_position_key, at, passed, first_miss_position_key"
                " FROM drill_attempts WHERE account = ? ORDER BY at, id",
                (self.account,),
            ).fetchall()
        return [
            DrillAttempt(key, at, bool(passed), miss) for key, at, passed, miss in rows
        ]
