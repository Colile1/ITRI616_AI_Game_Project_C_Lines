"""test_practice.py
Purpose: Check opponent choice, how the best version is judged, and that an
         interrupted training run continues where it stopped.
Author: Colile
"""

import csv
import json

import numpy as np
import pytest
import torch

import src.config as cfg
import src.training.train as training
from src.agents.dqn_agent import DQNAgent
from src.config import MODE_FIRST_TO_FOUR, MODE_POINTS_FULL, STATE_CHANNELS_V2, STATE_CHANNELS_V3, WARMUP_GAMES
from src.training.checkpoint import load_checkpoint, save_checkpoint
from src.training.practice import BestScore, default_teacher, make_teacher, pick_source


def shares(game_idx, pool_size, teacher_share):
    """How often each source is picked. Output: {source: share}."""
    rng = np.random.default_rng(0)
    picks = [pick_source(game_idx, pool_size, teacher_share, rng) for _ in range(4000)]
    return {name: picks.count(name) / len(picks) for name in ("teacher", "base", "pool", "self")}


def test_R01_teacher_fits_the_game():
    assert default_teacher(MODE_POINTS_FULL) == "points_heuristic"
    assert default_teacher(MODE_FIRST_TO_FOUR) == "heuristic"
    with pytest.raises(ValueError, match="Unknown teacher"):
        make_teacher("nobody")


def test_R02_teacher_share_is_respected():
    after = shares(WARMUP_GAMES, 5, 0.4)
    assert after["teacher"] == pytest.approx(0.4, abs=0.03)
    assert after["base"] == pytest.approx(0.05, abs=0.02)
    assert after["pool"] == pytest.approx(after["self"], abs=0.04)
    assert shares(0, 0, 0.05)["teacher"] == pytest.approx(0.3, abs=0.03), "warm-up"
    assert shares(WARMUP_GAMES, 0, 0.4)["pool"] == 0


def test_R03_points_versions_are_judged_against_the_teacher():
    best = BestScore()
    stats = lambda wins, margin: {"win_rate_vs_teacher": wins, "margin_vs_teacher": margin}
    assert best.improve(MODE_POINTS_FULL, stats(0.0, -9), 0)
    assert best.improve(MODE_POINTS_FULL, stats(0.0, -5), 250), "a smaller defeat is progress"
    assert not best.improve(MODE_POINTS_FULL, stats(0.0, -6), 500)
    assert best.improve(MODE_POINTS_FULL, stats(0.1, -7), 750), "wins count first"
    assert best.game == 750


def test_R04_first_to_four_still_prefers_short_games():
    best = BestScore()
    assert best.improve(MODE_FIRST_TO_FOUR, {"mean_ep_len": 12.0}, 0)
    assert not best.improve(MODE_FIRST_TO_FOUR, {"mean_ep_len": 13.0}, 100)
    assert best.improve(MODE_FIRST_TO_FOUR, {"mean_ep_len": 9.0}, 200)


def test_R05_checkpoint_restores_the_agent_exactly(tmp_path):
    agent = DQNAgent(8, in_channels=STATE_CHANNELS_V3)
    rng = np.random.default_rng(0)
    batch = {
        "states": rng.random((8, 12, 8, 8), dtype=np.float32), "actions": np.arange(8),
        "rewards": np.ones(8, dtype=np.float32), "next_states": rng.random((8, 12, 8, 8), dtype=np.float32),
        "dones": np.zeros(8, dtype=np.float32), "legal_masks_next": np.ones((8, 64), dtype=bool),
    }
    agent.update(batch)
    save_checkpoint(tmp_path, agent, {"game": 7, "best_value": [0.0, float("-inf")]})
    other = DQNAgent(8, in_channels=STATE_CHANNELS_V3)
    assert load_checkpoint(tmp_path, other) == {"game": 7, "best_value": [0.0, float("-inf")]}
    for saved, loaded in zip(agent.state_dict().values(), other.state_dict().values()):
        assert torch.equal(saved, loaded)
    assert not list(tmp_path.glob("*.tmp"))
    assert load_checkpoint(tmp_path / "empty", other) is None
    with pytest.raises(ValueError, match="input layers"):
        load_checkpoint(tmp_path, DQNAgent(8, in_channels=STATE_CHANNELS_V2))


@pytest.fixture
def small_run(tmp_path, monkeypatch):
    """Send output to a temporary folder and shorten evaluations. Output: run function."""
    import src.training.snapshot as snapshot
    import src.versioning.registry as registry
    monkeypatch.setattr(cfg, "MODELS_DIR", tmp_path / "models")
    monkeypatch.setattr(cfg, "RESULTS_DIR", tmp_path / "results")
    monkeypatch.setattr(registry, "MODELS_DIR", tmp_path / "models")
    monkeypatch.setattr(snapshot, "MODELS_DIR", tmp_path / "models")
    for name, value in (("EVAL_GAMES_VS_RANDOM", 4), ("EVAL_GAMES_VS_HEURISTIC", 4),
                        ("SNAPSHOT_INTERVAL", 4), ("MIN_POOL_WR", 0.0),
                        ("BATCH_SIZE", 16), ("GRADIENT_STEPS_PER_GAME", 1)):
        monkeypatch.setattr(training, name, value)
    # Elo plays 40 more games each time; test_train_smoke.py covers it.
    monkeypatch.setattr(training, "_elo_update", lambda elo, *args, **kwargs: elo)

    def run(games, **options):
        training.train(board_size=8, mode=MODE_POINTS_FULL, n_games=games, run_id="run_x",
                       channels=STATE_CHANNELS_V3, teacher_share=0.5, eval_every=2, **options)
        return tmp_path / "results" / "size_08" / "run_x", tmp_path / "models" / "size_08" / "run_x"
    return run


def test_R06_interrupted_run_continues_where_it_stopped(small_run, monkeypatch, capsys):
    real = training.play_episode
    played = []

    def stop_after_seven(*args):
        played.append(1)
        if len(played) > 7:
            raise KeyboardInterrupt
        return real(*args)

    monkeypatch.setattr(training, "play_episode", stop_after_seven)
    with pytest.raises(KeyboardInterrupt):
        small_run(10)
    monkeypatch.setattr(training, "play_episode", real)
    results, models = small_run(10, resume=True)

    said = capsys.readouterr().out
    assert "Continuing after game 6" in said
    assert "restored as opponents: 1" in said
    with (results / "training_log.csv").open(newline="") as log:
        rows = list(csv.DictReader(log))
    assert [int(row["game"]) for row in rows] == [0, 2, 4, 6, 8, 9]
    assert all(row["win_rate_vs_teacher"] and row["margin_vs_teacher"] for row in rows)
    snaps = json.loads((models / "registry.json").read_text())
    assert [snap["games_trained"] for snap in snaps] == [4, 8, 10]


def test_R07_resume_does_not_forget_the_best_version(small_run):
    results, _ = small_run(3)
    data = torch.load(results / "checkpoint.pt", weights_only=True)
    data["progress"].update(best_value=[1.0, 99.0], best_game=1)
    torch.save(data, results / "checkpoint.pt")
    before = (results / "best" / "weights.pt").read_bytes()
    small_run(6, resume=True)
    assert (results / "best" / "weights.pt").read_bytes() == before


def test_R08_bad_settings_stop_at_once(small_run):
    with pytest.raises(ValueError, match="teacher_share"):
        training.train(teacher_share=1.5)
    with pytest.raises(ValueError, match="Unknown teacher"):
        training.train(teacher="nobody")


def test_R09_a_resumed_run_does_not_repeat_the_first_choices(small_run, monkeypatch):
    seeds = []
    real = training._set_seed
    monkeypatch.setattr(training, "_set_seed", lambda seed: (seeds.append(seed), real(seed)))
    small_run(3, seed=1)
    assert seeds == [1]
    small_run(6, resume=True, seed=1)
    assert seeds[-1] == 1 + 3
