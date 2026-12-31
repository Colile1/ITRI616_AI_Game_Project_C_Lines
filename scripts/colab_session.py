"""colab_session.py
Purpose: Run one training session on a machine that can disappear at any time.
         Restores the run from a backup folder, trains, copies progress back every
         few minutes, and packs the result when the run is finished.
Author: Colile

Usage:
    python -m scripts.colab_session --backup /content/drive/MyDrive/c_lines --run-id run_pts_006 \
        --games 10000 -- --mode points_full --channels 12

Everything after "--" goes to src.training.train unchanged.
"""

from __future__ import annotations
import argparse
import csv
import os
import shutil
import subprocess
import sys
import threading
import zipfile
from pathlib import Path

import src.config as cfg

BACKUP_EVERY_SEC = 120
CLOCK_SLACK_SEC = 2           # Drive may round file times
RESUME_ONLY = "checkpoint.pt"   # needed to continue, not to use the result


def run_folders(run_id: str, size: int) -> list[Path]:
    """The folders a run writes to, relative to the project."""
    return [Path(kind) / f"size_{size:02d}" / run_id for kind in ("models", "results")]


def is_current(copy: os.stat_result, original: os.stat_result) -> bool:
    """True when the copy is newer than the original, or the same file."""
    age = copy.st_mtime - original.st_mtime
    return age > CLOCK_SLACK_SEC or (age >= -CLOCK_SLACK_SEC and copy.st_size == original.st_size)


def copy_newer(source: Path, target: Path) -> int:
    """Copy files that are missing from target or changed since. Never deletes.

    Each file is written under another name first, so an interruption cannot
    leave half a file behind. Output: number of files copied.
    """
    copied = 0
    if not source.is_dir():
        return copied
    for path in sorted(source.rglob("*")):
        if not path.is_file() or path.suffix == ".tmp":
            continue
        try:
            goal, state = target / path.relative_to(source), path.stat()
            if goal.exists() and is_current(goal.stat(), state):
                continue
            goal.parent.mkdir(parents=True, exist_ok=True)
            waiting = goal.with_name(goal.name + ".tmp")
            shutil.copy2(path, waiting)
            waiting.replace(goal)
            copied += 1
        except FileNotFoundError:
            continue   # the trainer replaced it while we looked; the next pass gets it
    return copied


def read_log(root: Path, run_id: str, size: int) -> list[dict]:
    """Rows of the run's training log, oldest first; empty when there is none."""
    path = root / run_folders(run_id, size)[1] / "training_log.csv"
    if not path.exists():
        return []
    with path.open(newline="") as log:
        return list(csv.DictReader(log))


def is_finished(root: Path, run_id: str, size: int, games: int) -> bool:
    """True when the run has reached its target and frozen its final version."""
    rows = read_log(root, run_id, size)
    figures = root / run_folders(run_id, size)[1] / "figures"
    return bool(rows) and int(rows[-1]["game"]) >= games - 1 and any(figures.glob("*.png"))


def summary(rows: list[dict]) -> str:
    """The first, best and latest evaluation, one per line."""
    if not rows:
        return "Evaluations: none yet"
    score = lambda row: (float(row["win_rate_vs_teacher"]), float(row["margin_vs_teacher"]))
    lines = []
    for label, row in (("First", rows[0]), ("Best", max(rows, key=score)), ("Latest", rows[-1])):
        wins, margin = score(row)
        lines.append(f"{label}: game {row['game']}, wins against the teacher {wins:.0%}, points margin {margin:+.1f}")
    return "\n".join(lines)


def pack(root: Path, run_id: str, size: int, target: Path) -> Path:
    """Zip the finished run without the resume file. Output: path of the zip."""
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as bundle:
        for folder in run_folders(run_id, size):
            for path in sorted((root / folder).rglob("*")):
                if path.is_file() and path.name != RESUME_ONLY:
                    bundle.write(path, path.relative_to(root))
    return target


def train_with_backup(command: list[str], root: Path, backup: Path, folders: list[Path],
                      every: float = BACKUP_EVERY_SEC) -> int:
    """Run the trainer and copy its folders to the backup until it ends.

    Output: the trainer's exit code. A stop request also makes a last copy.
    """
    done = threading.Event()

    def save() -> None:
        for folder in folders:
            copy_newer(root / folder, backup / folder)

    def keep_saving() -> None:
        while not done.wait(every):
            try:
                save()
            except OSError as err:   # Drive drops out now and then; training must not stop
                print(f"  [backup] Failed, will try again: {err}")

    helper = threading.Thread(target=keep_saving, daemon=True)
    helper.start()
    trainer = subprocess.Popen(command, cwd=root)
    try:
        return trainer.wait()
    except KeyboardInterrupt:
        trainer.terminate()
        trainer.wait()
        print("Stopped. Run the notebook again to continue.")
        return 130
    finally:
        done.set()
        helper.join()
        save()


def main() -> int:
    """Restore, train, back up and report. Output: exit code."""
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--backup", type=Path, required=True)
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--games", type=int, required=True)
    parser.add_argument("--size", type=int, default=8)
    parser.add_argument("options", nargs="*", help="options for src.training.train, after --")
    args = parser.parse_args()

    root, folders = cfg.ROOT_DIR, run_folders(args.run_id, args.size)
    for folder in folders:
        print(f"Restored {folder.as_posix()}: {copy_newer(args.backup / folder, root / folder)} files")

    if not is_finished(root, args.run_id, args.size, args.games):
        started = bool(read_log(root, args.run_id, args.size))
        print("Session: " + ("continuing an earlier one" if started else "first one"), flush=True)
        command = [sys.executable, "-u", "-m", "src.training.train", "--size", str(args.size),
                   "--run-id", args.run_id, "--games", str(args.games),
                   *(["--resume"] if started else []), *args.options]
        code = train_with_backup(command, root, args.backup, folders)
        if code:
            print(f"Training stopped with code {code}. Progress is saved in {args.backup}")
            return code

    print(summary(read_log(root, args.run_id, args.size)))
    print(f"Finished: {pack(root, args.run_id, args.size, args.backup / f'{args.run_id}.zip')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
