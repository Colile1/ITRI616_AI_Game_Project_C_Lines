"""practice.py
Purpose: Who the network practises against, and how its best version is judged.
Author: Colile
"""

from __future__ import annotations
from dataclasses import dataclass

import numpy as np

from src.agents.base_agent import BaseAgent
from src.agents.heuristic_agent import HeuristicAgent
from src.agents.points_heuristic_agent import PointsHeuristicAgent
from src.config import (
    MODE_FIRST_TO_FOUR, MODE_POINTS_FULL,
    WARMUP_GAMES, WARMUP_HEURISTIC_PROB, SELF_PLAY_MIX_PROB,
)

DEFAULT_TEACHER_SHARE = 0.05   # share of games against the teacher after the warm-up
BASE_SHARE = 0.05              # share against the base opponent, so it stays calibrated
TEACHERS = ("heuristic", "points_heuristic")


def default_teacher(mode: str) -> str:
    """The rule-based player that plays for the same goal as the game mode."""
    return "points_heuristic" if mode == MODE_POINTS_FULL else "heuristic"


def make_teacher(name: str) -> BaseAgent:
    """Build a teacher by name. Raises ValueError for an unknown name."""
    if name == "heuristic":
        return HeuristicAgent()
    if name == "points_heuristic":
        return PointsHeuristicAgent()
    raise ValueError(f"Unknown teacher '{name}'. Choose one of: {', '.join(TEACHERS)}")


def pick_source(game_idx: int, pool_size: int, teacher_share: float, rng=np.random) -> str:
    """Choose where the next opponent comes from.

    Inputs: game_idx; pool_size (int, earlier versions available);
            teacher_share (float 0..1, used after the warm-up); rng.
    Output: "teacher", "base", "pool" or "self".
    """
    if game_idx < WARMUP_GAMES:
        return "teacher" if rng.random() < max(WARMUP_HEURISTIC_PROB, teacher_share) else "base"
    draw = rng.random()
    if draw < teacher_share:
        return "teacher"
    if draw < teacher_share + BASE_SHARE:
        return "base"
    if not pool_size:
        return "self"
    return "pool" if rng.random() < SELF_PLAY_MIX_PROB else "self"


@dataclass
class BestScore:
    """How good the best saved version is. Bigger tuples are better."""
    value: tuple = ()
    game: int = -1

    @staticmethod
    def measure(mode: str, stats: dict) -> tuple:
        """Turn evaluation results into a comparable score.

        First to four: shorter evaluation games are better, as in earlier runs.
        Points: wins against the teacher first, then the average points margin,
        which still shows progress while every game is being lost.
        """
        if mode == MODE_FIRST_TO_FOUR:
            return (-float(stats.get("mean_ep_len", float("inf"))),)
        return (float(stats.get("win_rate_vs_teacher", 0.0)),
                float(stats.get("margin_vs_teacher", float("-inf"))))

    def improve(self, mode: str, stats: dict, game: int) -> bool:
        """Keep the new score when it beats the old one. Output: did it?"""
        new = self.measure(mode, stats)
        if self.value and new <= self.value:
            return False
        self.value, self.game = new, game
        return True
