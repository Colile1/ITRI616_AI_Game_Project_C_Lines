"""test_practice_opponents.py
Purpose: Check that the rule-based and search opponents keep playing sensibly in
         points mode after the first four in a row, when the game goes on.
Author: Colile
"""

import numpy as np
import pytest

from src.agents.alphabeta_agent import AlphaBetaAgent
from src.agents.heuristic_agent import HeuristicAgent
from src.agents.random_agent import RandomAgent
from src.config import MODE_FIRST_TO_FOUR, MODE_POINTS_FULL, PLAYER_1, PLAYER_2
from src.engine.board import setup_board
from src.engine.rules import makes_run_of_length
from src.game.encoding import build_legal_mask
from src.game.env import GameEnv


def board_after_first_four():
    """Player 1 to move, already holding a four, with a second one on offer."""
    board = setup_board(8)
    board.grid[0, 4:8] = PLAYER_1
    board.grid[6, 2:5] = PLAYER_1
    board.grid[3, 0:2] = PLAYER_2
    board.turn = 9
    return board


def choose(agent, board):
    """Ask *agent* for a move. Output: (row, col)."""
    agent.set_board(board)
    return divmod(agent.select_action(None, build_legal_mask(board)), board.size)


def test_P01_only_runs_through_the_new_piece_count():
    board = board_after_first_four()
    assert makes_run_of_length(board.grid, 6, 1, PLAYER_1, 8, 4)
    assert makes_run_of_length(board.grid, 6, 5, PLAYER_1, 8, 4)
    assert not makes_run_of_length(board.grid, 7, 7, PLAYER_1, 8, 4)


def test_P02_run_can_be_completed_from_the_middle():
    board = setup_board(8)
    board.grid[2, [1, 2, 4]] = PLAYER_2
    assert makes_run_of_length(board.grid, 2, 3, PLAYER_2, 8, 4)
    assert board.grid[2, 3] == 0


def test_P03_heuristic_builds_the_next_line_after_a_four():
    agent = HeuristicAgent(rng=np.random.default_rng(0))
    assert choose(agent, board_after_first_four()) in {(0, 3), (6, 1), (6, 5)}


def test_P04_search_keeps_scoring_after_a_four():
    agent = AlphaBetaAgent(depth=1, max_think_sec=30, mode=MODE_POINTS_FULL)
    assert choose(agent, board_after_first_four()) in {(0, 3), (6, 1), (6, 5)}


def test_P05_search_still_takes_the_win_in_first_to_four():
    board = setup_board(8)
    board.grid[4, 2:5] = PLAYER_1
    agent = AlphaBetaAgent(depth=1, max_think_sec=30, mode=MODE_FIRST_TO_FOUR)
    assert choose(agent, board) in {(4, 1), (4, 5)}


@pytest.mark.parametrize("make_agent", [
    lambda: HeuristicAgent(rng=np.random.default_rng(3)),
    lambda: AlphaBetaAgent(depth=1, max_think_sec=30, mode=MODE_POINTS_FULL),
], ids=["heuristic", "alphabeta"])
def test_P06_opponent_does_not_just_fill_the_first_empty_cell(make_agent):
    """The fault that made the old points-mode win rates meaningless."""
    env = GameEnv(board_size=8, mode=MODE_POINTS_FULL)
    agent, rival = make_agent(), RandomAgent(rng=np.random.default_rng(3))
    obs, done, first_empty, moves = env.reset(), False, 0, 0
    while not done:
        mask = env.legal_mask()
        if env.board.current_player == PLAYER_1:
            agent.set_board(env.board)
            action = agent.select_action(obs, mask)
            if mask.sum() > 8:  # near the end there is little left to choose from
                moves += 1
                first_empty += action == int(np.flatnonzero(mask)[0])
        else:
            action = rival.select_action(obs, mask)
        obs, _, done, _ = env.step(action)
    assert first_empty / moves < 0.4
