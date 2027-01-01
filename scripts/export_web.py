"""export_web.py
Purpose: Build everything the browser app needs from the Python project:
         quantised models, golden test fixtures and chart data.
Author:  Colile

Usage:
    python -m scripts.export_web
    python -m scripts.export_web --candidates DIR   # every snapshot, for the ladder search
    python -m scripts.export_web --model run_pts_006-best   # one network and its test positions
"""

from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path

import numpy as np
import torch

from src.config import MODELS_DIR, RESULTS_DIR, ROOT_DIR
from src.agents.dqn_agent import DQNAgent
from src.engine.board import setup_board
from src.engine.rules import apply_placement, check_terminal_mode1, check_terminal_mode2
from src.engine.scoring import compute_scores
from src.game.encoding import state_to_tensor
from scripts.web_export_format import fused_layers, quantised_forward, write_model

BOARD_SIZE = 8
SIZE_DIR = f"size_{BOARD_SIZE:02d}"
WEB_DIR = ROOT_DIR / "web"
FIXTURE_DIR = ROOT_DIR / "tests" / "web" / "fixtures"
OPPONENTS_PATH = WEB_DIR / "data" / "opponents.json"
CHART_RUNS = {"points_full": "run_pts_006", "first_to_four": "run_ftf_004"}
CHART_COLUMNS = ("win_rate_vs_random", "win_rate_vs_heuristic", "win_rate_vs_teacher", "mean_ep_len")


def snapshot_weights(run_id: str, gen: str) -> Path:
    """Path of one snapshot's weights file; gen "best" is the version the run judged best."""
    if gen == "best":
        return RESULTS_DIR / SIZE_DIR / run_id / gen / "weights.pt"
    return MODELS_DIR / SIZE_DIR / run_id / gen / "weights.pt"


def load_state(path: Path) -> dict:
    """Load a snapshot's tensors on the CPU."""
    return torch.load(path, map_location="cpu", weights_only=True)


def input_planes(state: dict) -> int:
    """How many input layers a network was trained with."""
    return state["stem.0.weight"].shape[1]


def random_boards(n: int, seed: int) -> list:
    """Return n boards at varied depths, reached by random play. Each keeps its moves."""
    rng = np.random.default_rng(seed)
    boards = []
    for _ in range(n):
        plies = int(rng.integers(0, BOARD_SIZE ** 2 + 1))
        board, moves = setup_board(BOARD_SIZE), []
        for cell in rng.permutation(BOARD_SIZE ** 2)[:plies]:
            board = apply_placement(board, *divmod(int(cell), BOARD_SIZE))
            moves.append(int(cell))
        boards.append((board, moves))
    return boards


def move_agreement(state: dict, boards: list) -> float:
    """Share of positions where the quantised and original networks pick the same move."""
    planes = input_planes(state)
    agent = DQNAgent(BOARD_SIZE, eval_only=True, in_channels=planes)
    agent.load_state_dict(state)
    playable = [b for b, _ in boards if b.turn < BOARD_SIZE ** 2]
    small = quantised_forward(fused_layers(state), np.stack([state_to_tensor(b, planes) for b in playable]))
    same = 0
    for board, q_small in zip(playable, small):
        q_full = agent.q_values(state_to_tensor(board, planes))
        blocked = board.grid.ravel() != 0
        q_full[blocked] = q_small[blocked] = -np.inf
        same += int(q_full.argmax() == q_small.argmax())
    return same / len(playable)


def export_model(model_id: str, boards: list) -> None:
    """Write one network as web/models/<model_id>.bin and report how faithful it is."""
    state = load_state(snapshot_weights(*model_id.rsplit("-", 1)))
    size = write_model(fused_layers(state), BOARD_SIZE, WEB_DIR / "models" / f"{model_id}.bin")
    print(f"{model_id}: {size / 1024:.0f} KB, same move {move_agreement(state, boards):.1%}")


def export_models(boards: list) -> list[str]:
    """Write one .bin per network named in opponents.json. Returns the model ids."""
    opponents = json.loads(OPPONENTS_PATH.read_text(encoding="utf8"))["opponents"]
    ids = sorted({o["model"] for o in opponents if o.get("model")})
    for model_id in ids:
        export_model(model_id, boards)
    return ids


def export_fixtures(boards: list, model_id: str) -> None:
    """Write golden positions with the Python engine's answers, for the JS tests.

    One file per number of input layers. Layer 5 is a fraction and is checked
    apart; layers 10 and 11 are stored in sixteenths of a point, as whole numbers.
    """
    run_id, gen = model_id.rsplit("-", 1)
    state = load_state(snapshot_weights(run_id, gen))
    layers, n_planes = fused_layers(state), input_planes(state)
    cases = []
    for board, moves in boards:
        obs = state_to_tensor(board, n_planes)
        cases.append({
            "moves": moves,
            "scores": list(compute_scores(board)),
            "firstToFour": list(check_terminal_mode1(board)),
            "pointsFull": list(check_terminal_mode2(board)),
            "planes": ["".join("1" if v else "0" for v in plane.ravel())
                       for i, plane in enumerate(obs[:10]) if i != 5],
            "points": [[round(float(v) * 16) for v in plane.ravel()] for plane in obs[10:]],
            "q": [round(float(v), 5) for v in quantised_forward(layers, obs[None])[0]],
        })
    FIXTURE_DIR.mkdir(parents=True, exist_ok=True)
    payload = {"model": model_id, "planes": n_planes, "cases": cases}
    (FIXTURE_DIR / f"golden-{n_planes}.json").write_text(json.dumps(payload, separators=(",", ":")), encoding="utf8")
    print(f"Golden positions, {n_planes} layers: {len(cases)}")


def export_charts() -> None:
    """Write the training curves shown on the 'How the AI learned' page."""
    out = {}
    for mode, run_id in CHART_RUNS.items():
        with open(RESULTS_DIR / SIZE_DIR / run_id / "training_log.csv", newline="") as f:
            # A resumed run logs some games twice; keep the later attempt.
            by_game = {int(r["game"]): r for r in csv.DictReader(f)}
        rows = [by_game[game] for game in sorted(by_game)]
        out[mode] = {"run": run_id, "game": [int(r["game"]) for r in rows]}
        for column in CHART_COLUMNS:
            if column not in rows[0]:   # older runs had no teacher
                continue
            out[mode][column] = [float(r[column]) if r[column] else None for r in rows]
    (WEB_DIR / "data" / "training.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf8")
    print(f"Training curves: {len(out)}")


def export_candidates(out_dir: Path) -> None:
    """Export every 8x8 snapshot so the tournament can choose the ladder."""
    for path in sorted((MODELS_DIR / SIZE_DIR).glob("run_*/gen_*/weights.pt")):
        write_model(fused_layers(load_state(path)), BOARD_SIZE,
                    out_dir / f"{path.parent.parent.name}-{path.parent.name}.bin")
    print(f"Candidates: {len(list(out_dir.glob('*.bin')))}")


def main() -> None:
    """Parse arguments and run the requested export."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--candidates", type=Path, help="export every snapshot to this folder instead")
    parser.add_argument("--model", help="export only this network, with its test positions")
    args = parser.parse_args()
    if args.candidates:
        export_candidates(args.candidates)
        return
    if args.model:
        export_model(args.model, random_boards(400, seed=1))
        export_fixtures(random_boards(60, seed=2), args.model)
        return
    ids = export_models(random_boards(400, seed=1))
    by_planes = {input_planes(load_state(snapshot_weights(*i.rsplit("-", 1)))): i for i in reversed(ids)}
    for model_id in by_planes.values():
        export_fixtures(random_boards(60, seed=2), model_id)
    export_charts()


if __name__ == "__main__":
    main()
