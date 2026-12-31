# Desktop app, training and evaluation

Everything that runs in Python. The website is described in the [main README](../README.md).

## Install

Python 3.11 or newer. No graphics card is needed.

```bash
python -m venv .venv
.venv\Scripts\activate            # Windows
# source .venv/bin/activate       # macOS or Linux
pip install -r requirements.txt
```

## Play the desktop app

```bash
python -m src.ui.app
```

Every saved training snapshot is a selectable opponent. The desktop app also has saved replays and statistics.

| Input | Action |
|---|---|
| Click, or arrow keys and Enter | Place a piece |
| `U` or `Ctrl+Z` | Undo, including the AI's reply |
| `Ctrl+Y` | Redo |
| `H` | Hint |
| `T` | Threat overlay |
| `E` | Evaluation meter |
| `Q` | Resign |
| `F1` or `?` | Help |
| `Esc` | Back |

## Train

```bash
# Basic training
python -m src.training.train --size 8 --mode first_to_four --games 10000

# Resume a previous run
python -m src.training.train --size 8 --mode first_to_four --games 20000 --run-id run_ftf_004 --resume

# Resume with parallel workers (faster, uses multiple CPU cores)
python -m src.training.train --size 8 --mode first_to_four --games 20000 --run-id run_ftf_004 --resume --workers 4

# Use the best model from a previous run as the training opponent
python -m src.training.train --size 8 --mode first_to_four --games 20000 --run-id run_ftf_004 --resume --prev-best results/size_08/run_ftf_003/best/weights.pt --benchmark alphabeta_d4 --workers 4
```

To train on a free Colab GPU, see [notebooks](../notebooks/README.md).

Key flags:

| Flag | Description |
|------|-------------|
| `--size N` | Board size (8–12) |
| `--mode` | `first_to_four` or `points_full` |
| `--games N` | Total games from 0 (resume picks up from last snapshot) |
| `--run-id ID` | Run identifier; auto-assigned if omitted |
| `--resume` | Continue from the last evaluation, or the latest snapshot for older runs |
| `--prev-best PATH` | Frozen model used as static training opponent |
| `--workers N` | Parallel episode collection (4 recommended for single run) |
| `--benchmark NAME` | Fixed eval opponent e.g. `alphabeta_d4` |
| `--load-weights PATH` | Seed agent weights from a specific file |
| `--start-game N` | Override starting game counter |
| `--channels 10\|12` | Input layers. 12 has the corrected points-game layers; 10 matches the published networks |
| `--teacher NAME` | Rule-based practice opponent. By default the one that fits the game |
| `--teacher-share X` | Share of games against the teacher after the warm-up, 0 to 1 |
| `--eval-every N` | Games between evaluations. A stopped run continues from the last one |

## Evaluate a snapshot

```bash
python -m scripts.demo_eval --gen 10 --games 50
```

Points-mode results logged before 31 December 2026 are inflated by a fault in the practice opponents that has since been fixed. Read [benchmark-finding.md](benchmark-finding.md) before quoting them.

## Repeat the published runs

| Goal | Command |
|---|---|
| Redraw the figures from saved logs | `python scripts/make_report_figures.py` |
| Train points mode again (hours; numbers will differ, because the opponents were repaired) | `python -m src.training.train --games 10000 --size 8 --benchmark alphabeta_d4 --run-id reproduce_pts` |
| Train on Google Colab | [Colab guide](../collab_in_traning_guide.md) |

## What a run writes

| Path | Contents |
|---|---|
| `results/size_08/<run>/training_log.csv` | Loss, win rates, Elo and speed every 100 games |
| `results/size_08/<run>/benchmark_log.csv` | Benchmark results |
| `results/size_08/<run>/game_log.csv` | Every game's result |
| `results/size_08/<run>/figures/` | Charts |
| `models/size_08/<run>/gen_NNN/` | Frozen networks and their details |

## Tests

```bash
python -m pytest tests/ --ignore=tests/integration   # fast
python -m pytest tests/                              # includes a real training run, slow
```
