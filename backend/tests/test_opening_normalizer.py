import pytest

from opening_normalizer import OpeningNormalizer


@pytest.mark.parametrize(
    ("raw", "normalized"),
    [
        ("Vienna: Accepted", "Accepted"),
        ("Sicilian: Main Line", "Main Line"),
        ("Italian-Game", "Italian Game"),
        ("Italian Game-4.exd5", "Italian Game"),
        ("  London   System  ", "London System"),
        ("", ""),
    ],
)
def test_normalize(raw, normalized):
    assert OpeningNormalizer.normalize(raw) == normalized


@pytest.mark.parametrize(
    ("eco_url", "name"),
    [
        (
            "https://www.chess.com/openings/Italian-Game-Two-Knights-Defense",
            "Italian Game Two Knights Defense",
        ),
        ("https://www.chess.com/openings/Italian-Game-4.exd5", "Italian Game"),
        ("https://www.chess.com/games/archive", ""),
        ("", ""),
    ],
)
def test_an_eco_url_gives_the_opening_name_from_its_slug(eco_url, name):
    assert OpeningNormalizer.from_eco_url(eco_url) == name


@pytest.mark.parametrize(
    ("study", "chapter", "pair"),
    [
        ("Vienna Game", "Vienna Game - Accepted", ("Vienna Game", "Accepted")),
        ("Vienna Game", "Vienna: Accepted", ("Vienna Game", "Accepted")),
        ("Vienna Game", "Vienna Game", ("Vienna Game", "Vienna Game")),
        ("Vienna Game", "Falkbeer", ("Vienna Game", "Falkbeer")),
    ],
)
def test_a_chapter_name_drops_the_study_name_it_repeats(study, chapter, pair):
    assert OpeningNormalizer.from_study_chapter_pair(study, chapter) == pair
