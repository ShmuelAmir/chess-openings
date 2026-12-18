from pathlib import Path

import pytest

from database import DEFAULT_DB_PATH
from drill_attempts import DrillAttemptStore
from exclusions import ExclusionStore
from game_cache import GameCache
from sync import RepertoireSyncLog


def test_without_db_path_the_file_is_backend_chess_games_db(monkeypatch):
    monkeypatch.delenv("DB_PATH", raising=False)

    assert DEFAULT_DB_PATH == Path(__file__).parent.parent / "chess_games.db"
    assert GameCache().db_path == str(DEFAULT_DB_PATH)


@pytest.mark.parametrize(
    "open_store",
    [
        lambda: GameCache(),
        lambda: ExclusionStore("me"),
        lambda: DrillAttemptStore("me"),
        lambda: RepertoireSyncLog(user="me"),
    ],
    ids=["games", "exclusions", "drill attempts", "repertoire sync log"],
)
def test_every_store_keeps_its_data_in_the_file_db_path_names(
    open_store, monkeypatch, tmp_path
):
    db = tmp_path / "volume" / "app.db"
    db.parent.mkdir()
    monkeypatch.setenv("DB_PATH", str(db))

    store = open_store()

    assert store.db_path == str(db)
    assert db.exists()
