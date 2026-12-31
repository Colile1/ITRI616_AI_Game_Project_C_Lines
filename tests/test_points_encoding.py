"""test_points_encoding.py
Purpose: Check the fast scoring and encoding code against the slow, obvious
         versions, and the 12-layer encoding used to train the points game.
Author: Colile
"""

import numpy as np
import pytest

from src.config import EMPTY, PLAYER_1, PLAYER_2, STATE_CHANNELS_V2, STATE_CHANNELS_V3
from src.engine.board import setup_board
from src.engine.rules import apply_placement, has_run_of_length
from src.engine.scoring import points_gained, score_board
from src.game.encoding import POINTS_SCALE, state_to_tensor


def random_boards(count, seed=0):
    """Positions of every age from random play. Output: list of Board."""
    rng = np.random.default_rng(seed)
    boards = []
    for _ in range(count):
        board = setup_board(8)
        for idx in rng.permutation(64)[: rng.integers(0, 64)]:
            board = apply_placement(board, *divmod(int(idx), 8))
        boards.append(board)
    return boards


def after(grid, cell, player):
    """The grid with one more piece."""
    trial = grid.copy()
    trial[cell] = player
    return trial


BOARDS = random_boards(40)


def test_V01_points_gained_equals_the_change_in_score():
    for board in BOARDS:
        for player in (PLAYER_1, PLAYER_2):
            base = score_board(board.grid, player, 8)
            for cell in zip(*np.where(board.grid == EMPTY)):
                slow = score_board(after(board.grid, cell, player), player, 8) - base
                assert points_gained(board.grid, *cell, player, 8) == pytest.approx(slow)


def test_V02_ten_layer_encoding_is_unchanged():
    """The published networks depend on these layers, fault included."""
    for board in BOARDS:
        got = state_to_tensor(board, STATE_CHANNELS_V2)
        assert got.shape == (10, 8, 8) and got.dtype == np.float32
        for layer, player in ((8, board.current_player), (9, 3 - board.current_player)):
            slow = np.zeros((8, 8), dtype=np.float32)
            for cell in zip(*np.where(board.grid == EMPTY)):
                slow[cell] = has_run_of_length(after(board.grid, cell, player), player, 8, 4)
            np.testing.assert_array_equal(got[layer], slow)


def test_V03_twelve_layers_mark_only_cells_that_complete_a_four():
    board = setup_board(8)
    board.grid[0, 4:8] = PLAYER_1
    board.grid[6, 2:5] = PLAYER_1
    old, new = (state_to_tensor(board, n) for n in (STATE_CHANNELS_V2, STATE_CHANNELS_V3))
    assert old[8].sum() == 57, "the old layer marks every empty cell"
    assert {tuple(map(int, c)) for c in zip(*np.where(new[8]))} == {(0, 3), (6, 1), (6, 5)}
    np.testing.assert_array_equal(old[:8], new[:8])


def test_V04_points_layers_show_what_each_cell_is_worth():
    for board in BOARDS[:10]:
        planes = state_to_tensor(board, STATE_CHANNELS_V3)
        assert planes.shape == (12, 8, 8)
        for layer, player in ((10, board.current_player), (11, 3 - board.current_player)):
            for r in range(8):
                for c in range(8):
                    worth = points_gained(board.grid, r, c, player, 8) if board.grid[r, c] == EMPTY else 0
                    assert planes[layer, r, c] == pytest.approx(worth * POINTS_SCALE)


def test_V05_encoding_does_not_change_the_board():
    board = BOARDS[5]
    before = board.grid.copy()
    state_to_tensor(board, STATE_CHANNELS_V3)
    np.testing.assert_array_equal(board.grid, before)
