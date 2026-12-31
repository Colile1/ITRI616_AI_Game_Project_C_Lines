# Colab Training Guide

How to run a training session for this project on a Google Colab GPU instead of
your laptop.

Everything you need is in [`notebooks/colab_train.ipynb`](notebooks/colab_train.ipynb).
This guide explains what each step does, what you should see, and what to do
when something goes wrong.

---

## What this session trains

| | |
|---|---|
| Run ID | `run_ftf_005` |
| Mode | `first_to_four` (FTF) |
| Board | 8×8 |
| Seeded from | `models/size_08/run_ftf_004/gen_009/weights.pt` |
| Starting point | game 9,000 — mean episode length 8.93, WR vs heuristic 17%, Elo 782.7 |
| Target | 20,000 games |

FTF is the weaker of the two modes and the one worth spending GPU time on.
`points_full` already reaches 100% win rate vs the heuristic, so extra compute
there buys very little.

### Why `gen_009` and not `best/weights.pt`

`run_ftf_004` was trained across two sittings. The second sitting reset its
internal best-score tracker, so it overwrote `best/weights.pt` at game 16,300
with a model whose mean episode length was about 19 — much worse than the
genuine best of 8.7 around game 9,100. `gen_009` is the real best checkpoint.

**This trap applies to any run you continue across two sittings.** Always check
`training_log.csv` rather than trusting `best/weights.pt` on a resumed run.

---

## Before you start

1. **The code must be pushed to `origin/submission`.** The notebook clones from
   GitHub, so uncommitted laptop changes are invisible to it. This is already
   done — the notebook also checks at setup and stops with a clear message if
   the clone is ever stale.

2. **You need a Google account with some Drive space.** Checkpoints are mirrored
   to `MyDrive/ITRI616_flat4`. Budget a few hundred MB.

3. **Attach a GPU runtime.** In the Colab UI: `Runtime > Change runtime type >
   Hardware accelerator: T4 GPU`. Do this *before* running any cells.

You can drive this either from the VS Code Colab extension (what you are already
using) or from the browser at [colab.research.google.com](https://colab.research.google.com).
Both work. The only difference is noted under [Downloading results](#downloading-results).

---

## Running a session

Open `notebooks/colab_train.ipynb` and run the cells in order. Cells 1–6 are
setup and take about two minutes.

### Cell 1 — Runtime check

Reports the GPU, vCPU count, RAM and disk. It never raises — every probe is
optional, so a missing tool is reported rather than crashing the cell.

If you see `NO GPU on this runtime`, the cell prints exactly how to attach one.
See the [troubleshooting entry](#troubleshooting) for what to do if none is
available.

Note the vCPU count — free Colab typically gives 2, which matters for the
throughput expectations below.

### Cell 2 — Run configuration

The only cell you would normally edit. Defaults are set for `run_ftf_005`; see
[Configuration reference](#configuration-reference) if you want to change the
target.

### Cell 3 — Mount Google Drive

Authorise when prompted. Creates `MyDrive/ITRI616_flat4` with `logs/`, `models/`
and `results/` subfolders.

### Cell 4 — Clone the repo and install dependencies

Clones the `submission` branch to `/content/flat4` and adds it to the Python
path. Colab already ships torch, numpy and matplotlib, so usually nothing is
installed. `pygame` is deliberately skipped — the training code never imports
it, only the interactive UI does.

This cell also verifies the clone contains the features the notebook needs and
stops immediately if not. Ending on `Required training features present in the
clone.` means you are good.

### Cell 5 — Restore previous progress

Copies any existing `run_ftf_005` snapshots and logs from Drive back to the
clone. On a first session it prints `nothing to restore` — that is correct. On a
later session it tells you the latest snapshot and its game count.

**Do not skip this cell on a resumed session.** It is what makes `--resume` able
to find your previous work.

### Cell 6 — Device probe (recommended)

Takes about a minute and answers a question you should not assume: **is the GPU
actually faster here?** On a CPU-only runtime it measures CPU alone and skips
the pointless CUDA attempt.

It finishes by comparing the measured rate against your ~165 games/hour laptop
baseline and estimating total compute time, so you can decide whether the
session is worth running before committing hours to it. Treat that estimate as
optimistic — the probe skips the periodic evaluation and benchmark games, which
dominate a real run.

The network is small — a 4-block ResNet, 64 channels, on an 8×8 board. Training
mixes many *single-state* forward passes (game simulation, evaluation,
benchmarking) with a few *batched* gradient steps. GPUs win clearly on the
batched work and can genuinely lose on single-state passes, where kernel launch
latency dominates. So the probe measures both and picks the winner.

Skipping this cell is fine — cell 8 falls back to CUDA if available.

### Cell 7 — Build the training command

Detects whether this is a fresh start or a resume and prints the exact command.
Nothing runs yet. You should see either:

```
FRESH START seeded from models/size_08/run_ftf_004/gen_009/weights.pt at game 9000
```

or

```
RESUMING from gen_00N @ NNNNN games, Elo NNN.N
```

Both carry the Elo forward. Without that the Elo curve would restart at 800
every session and the graph would be meaningless.

### Cell 8 — Launch

Starts the trainer detached, so it keeps running after the cell finishes and
after you close the tab. Also starts a background loop that mirrors progress to
Drive every two minutes.

Waits 20 seconds and prints the process ID plus the first 30 log lines. You want
to see a pid and the training banner. Re-running this cell will not start a
second trainer.

### Cell 9 — Monitor

Run this whenever you want to check in, including in a completely fresh session
after a disconnect. Shows current game, throughput, the key metrics, the best
mean episode length so far, and an estimate of time remaining.

---

## What success looks like

The metric that matters in FTF mode is **mean episode length — lower is
better**. It is what the trainer uses to decide when to save a best checkpoint.

| Metric | Starting point | `run_ftf_004` best |
|---|---|---|
| Mean episode length | 8.9 | 8.7 |
| WR vs heuristic | 17% | ~21% peak |
| WR vs random | 100% | 100% |
| Elo | 782.7 | ~814 |

Be realistic about the target: `run_ftf_004` plateaued and its Elo gains stalled
after roughly 12,000 games. More compute on the same curriculum may not break
that plateau. If 20,000 games land in the same place, the limitation is probably
the curriculum or reward shaping rather than training volume — that is a finding
worth reporting, not a failed run.

### Throughput expectations

Your laptop baseline was **150–180 games/hour**. Colab may not beat it, and that
is expected rather than a problem:

- The workload is dominated by game simulation, which is single-threaded Python.
- Free Colab gives 2 vCPUs against your 8-core i5.
- The GPU accelerates only the batched gradient steps.

The real benefit is that your laptop is free while it runs.

Wall-clock time here goes mostly into *measurement*, not learning. Every 100
training games the loop also plays 340 evaluation games (200 vs random, 100 vs
heuristic, 40 for Elo). By default it would also play 128 games against a
depth-4 alpha-beta search — a single such check was measured at over 15 minutes
locally. That benchmark is purely diagnostic, so the notebook sets
`--benchmark-every 500` instead of the default 100. The evaluation games feed
your report metrics and are left alone.

---

## Multiple sessions

Free Colab caps a session at roughly 12 hours and disconnects after about 90
minutes idle, so 20,000 games will take several sessions. This is fully
supported.

A snapshot is written every 1,000 games and the Drive mirror runs every two
minutes, so a dropped session costs at most the games since the last snapshot.

**To continue:** open the notebook in a new session and run cells 1–8 again.
Cell 5 restores from Drive, cell 7 detects the existing run and switches to
`--resume`, and cell 8 picks up from the last snapshot.

There is nothing else to remember — the same cells work for both a first and a
tenth session.

---

## Getting results back to your laptop

**Option A — Drive (automatic).** Everything is already in
`MyDrive/ITRI616_flat4/`. Copy `models/size_08/run_ftf_005/` and
`results/size_08/run_ftf_005/` into the matching folders in your local project.

**Option B — git (cell 10).** Commits the run folders and pushes to
`submission`. Needs a GitHub personal access token with `repo` scope, entered
via a hidden prompt. Then `git pull` on the laptop.

Only useful once training has written something. If the run has produced no
output yet, the cell says so and stops rather than failing. Entering a blank
token commits locally without pushing, so you can re-run the cell later to push.

Use a short-lived token and revoke it when the project is done. The token stays
in memory for the session, and the cell deliberately never prints the push
output because the remote URL embeds it.

### Downloading results

Cell 11's second code cell forces an immediate Drive mirror, builds a zip and
copies it to Drive.

`files.download()` only works in the browser Colab UI, **not** in a VS Code
session attached to a Colab runtime. The cell handles this and tells you to use
the Drive copy instead.

### Using a Colab-trained model on your laptop

It just works. Snapshot metadata records absolute paths, so a run created under
`/content/...` would normally be unloadable on Windows. The registry now repairs
a stale path to the correct local snapshot folder, so `--resume` and the
level-select UI both find the weights.

---

## Troubleshooting

**`ModuleNotFoundError: No module named 'src'`**
You ran a training command without running cell 4, or you are in a different
notebook. Cell 4 clones the repo, sets the working directory and adds it to
`sys.path`. This is exactly what happened in the scratch `0.ipynb`.

**`unrecognized arguments: --benchmark-every`**
The cloned branch is older than the notebook. Push the training changes to
`origin/submission`, then re-run cell 4. Cell 4 now catches this before launch.

**`NO GPU on this runtime`**
You are on a CPU runtime. `Runtime > Change runtime type > Hardware accelerator:
T4 GPU > Save`, then re-run from cell 1. Changing the runtime type **restarts
it**, so all setup cells must be run again.

If no GPU option is offered, or you get one and it disappears, your free-tier
GPU quota is used up — it resets after a few hours. You have three choices:

- Wait for the quota to reset.
- Run on CPU anyway. This works, but a free Colab CPU runtime will almost
  certainly be slower than your laptop. Only worth it to free the laptop up.
- Train locally instead.

Cell 6 measures the actual throughput and tells you how it compares to your
laptop baseline, so run it before committing to a long CPU session.

**`FileNotFoundError: ... 'nvidia-smi'`**
Fixed. If you still see it, your notebook copy predates the fix — re-pull the
`submission` branch. The same class of bug (a missing optional binary raising
rather than returning non-zero) was also fixed for `rsync`, `pgrep`, `pkill`,
`free` and `zip`, so all of those are now optional.

**Cell 8 shows `NOT RUNNING`**
The trainer died during startup. The cell prints the first 30 log lines — read
those. Most likely causes are a missing seed weights file (cell 4 reports
`seed weights present:`) or a bad path in cell 2.

**Session disconnected mid-run**
Normal. Re-run cells 1–8 in a new session. You lose at most the games since the
last snapshot.

**Never run cell 5 while a trainer is already running**
Cell 5 now refuses to, but the reason matters. `rsync` replaces a file by
renaming a temp copy over it. A running trainer holds `training_log.csv`,
`game_log.csv` and `benchmark_log.csv` open for the whole run, so replacing them
leaves it writing to an orphaned inode — its future rows go nowhere while
snapshots keep working normally.

The symptom is cell 9 showing a game number that never advances even though the
trainer is alive. If that happens, stop the trainer (cell 11), re-run cell 8 to
resume from the last snapshot, and the logs reattach. Model progress is not lost
— snapshots are written as fresh files each time.

**Drive mount fails or hangs in VS Code**
The auth flow sometimes does not render in the VS Code extension. Open the same
notebook in the browser Colab UI, mount there, then return to VS Code.

**Throughput far below 150 games/hour**
Check cell 6's verdict — if CPU won, re-run cell 8 after setting `DEVICE = "cpu"`.
Otherwise raise `BENCHMARK_EVERY` (or drop `BENCHMARK` entirely for a session)
to cut the alpha-beta diagnostic cost.

**Cell 10: `CalledProcessError ... 'git add' ... exit status 128`**
Fixed. This was `git add` being handed folders that do not exist yet — exit 128
is `fatal: pathspec did not match any files`. The cell now checks first and tells
you there is nothing to push.

The underlying situation is simply that the run has produced no output yet.
There is nothing to commit until training has written something: an eval row
lands every 100 games, a snapshot every 1000. Use cell 9 to confirm progress
before pushing.

**Want to stop early**
Cell 11's first code cell stops both the trainer and the mirror. Progress up to
the last mirror is already safe in Drive.

---

## Configuration reference

All in cell 2.

| Setting | Default | Notes |
|---|---|---|
| `RUN_ID` | `run_ftf_005` | Change for a different run. A new ID starts fresh. |
| `MODE` | `first_to_four` | Or `points_full`. |
| `TOTAL_GAMES` | `20000` | Absolute target, not "games from here". |
| `SEED_WEIGHTS` | `run_ftf_004/gen_009` | Ignored once the run has its own snapshots. |
| `SEED_GAME` | `9000` | Sets the epsilon schedule correctly. |
| `SEED_ELO` | `782.7` | Starting Elo for a fresh run. |
| `LR_START` | `2e-4` | Fine-tuning rate. The full `1e-3` would wipe the seeded policy. |
| `SEED` | `1` | Fixed for reproducibility. |
| `BENCHMARK` | `alphabeta_d4` | Diagnostic opponent. |
| `BENCHMARK_EVERY` | `500` | Raise to go faster, lower for a finer benchmark curve. |
| `WORKERS` | `1` | See warning below. |
| `SYNC_SECONDS` | `120` | Drive mirror interval. |

### A warning about `WORKERS`

`--workers` greater than 1 is **not** simply a parallel version of the same
training. The parallel code path forces every opponent to `HeuristicAgent`,
bypassing self-play and the snapshot pool entirely. That is a different
curriculum, and results would not be comparable to `run_ftf_004`.

Free Colab only gives 2 vCPUs, so the speedup would be small anyway. Leave it
at 1 unless you are deliberately running a heuristic-only experiment.

### Forcing a device anywhere in the project

`FLAT4_DEVICE=cpu` or `FLAT4_DEVICE=cuda` overrides device selection for any
entry point, on Colab or locally. Episode-collection workers set it to `cpu`
themselves, since they only ever run single-state inference and a per-worker
CUDA context would be pure overhead.

---

## How persistence works

Training writes to ordinary folders inside the clone at `/content/flat4`, and a
background loop mirrors them to Drive every `SYNC_SECONDS`.

The run folders are deliberately **not** symlinked into Drive. Symlinks would
make git record them as symlinks rather than files, which breaks the push-back
path in cell 10, and Drive's FUSE layer adds write latency.

The mirror is copy-only and skips empty sources, so it can never delete your
Drive backup — even if you run cell 8 in a fresh session before the cell 5
restore.
