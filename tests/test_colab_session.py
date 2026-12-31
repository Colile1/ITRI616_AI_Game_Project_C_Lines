"""test_colab_session.py
Purpose: Check that a training session survives being cut off and packs its result.
Author: Colile
"""

import os
import sys
import zipfile

from scripts.colab_session import copy_newer, is_finished, pack, read_log, run_folders, summary, train_with_backup

HEADER = "game,win_rate_vs_teacher,margin_vs_teacher\n"
RUN = "run_x"


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)


def make_run(root, rows, figures=False):
    models, results = (root / folder for folder in run_folders(RUN, 8))
    write(results / "training_log.csv", HEADER + "".join(rows))
    write(results / "checkpoint.pt", "resume")
    write(models / "gen_001" / "weights.pt", "weights")
    if figures:
        write(results / "figures" / "loss.png", "png")


def test_S01_copies_only_what_changed_and_never_deletes(tmp_path):
    here, there = tmp_path / "a", tmp_path / "b"
    write(here / "x" / "one.txt", "1")
    write(there / "kept.txt", "old")
    assert copy_newer(here, there) == 1
    assert copy_newer(here, there) == 0
    write(here / "x" / "one.txt", "22")
    assert copy_newer(here, there) == 1
    assert (there / "x" / "one.txt").read_text() == "22"
    assert (there / "kept.txt").exists()
    assert copy_newer(tmp_path / "missing", there) == 0


def test_S02_an_older_backup_does_not_overwrite_newer_work(tmp_path):
    backup, local = tmp_path / "backup", tmp_path / "local"
    write(backup / "log.csv", "old!")
    os.utime(backup / "log.csv", (1000, 1000))
    write(local / "log.csv", "newer")
    copy_newer(backup, local)
    assert (local / "log.csv").read_text() == "newer"


def test_S03_finished_means_target_reached_and_final_charts_drawn(tmp_path):
    assert not is_finished(tmp_path, RUN, 8, 10)
    make_run(tmp_path, ["0,0,-9\n", "9,0.1,-2\n"])
    assert not is_finished(tmp_path, RUN, 8, 10), "cut off before the final version"
    make_run(tmp_path, ["0,0,-9\n", "9,0.1,-2\n"], figures=True)
    assert is_finished(tmp_path, RUN, 8, 10)
    assert not is_finished(tmp_path, RUN, 8, 20)


def test_S04_summary_names_the_best_evaluation(tmp_path):
    make_run(tmp_path, ["0,0,-9\n", "5,0.2,-4\n", "9,0.1,-2\n"])
    text = summary(read_log(tmp_path, RUN, 8))
    assert "Best: game 5, wins against the teacher 20%, points margin -4.0" in text
    assert summary([]) == "Evaluations: none yet"


def test_S05_progress_is_saved_even_when_training_fails(tmp_path):
    root, backup = tmp_path / "project", tmp_path / "drive"
    root.mkdir()
    folder = run_folders(RUN, 8)[1]
    script = f"import pathlib,sys; p=pathlib.Path({folder.as_posix()!r}); p.mkdir(parents=True); (p/'a.txt').write_text('x'); sys.exit(3)"
    assert train_with_backup([sys.executable, "-c", script], root, backup, [folder], every=60) == 3
    assert (backup / folder / "a.txt").read_text() == "x"


def test_S06_progress_is_saved_while_training_runs(tmp_path):
    root, backup = tmp_path / "project", tmp_path / "drive"
    root.mkdir()
    folder = run_folders(RUN, 8)[1]
    # The trainer ends well only if its file reaches the backup before it exits.
    script = (f"import pathlib,sys,time; f=pathlib.Path({folder.as_posix()!r}); f.mkdir(parents=True); (f/'a.txt').write_text('x')\n"
              f"b=pathlib.Path({str(backup / folder / 'a.txt')!r})\n"
              "for _ in range(100):\n    if b.exists(): sys.exit(0)\n    time.sleep(0.1)\nsys.exit(1)")
    assert train_with_backup([sys.executable, "-c", script], root, backup, [folder], every=0.2) == 0


def test_S07_the_bundle_has_everything_but_the_resume_file(tmp_path):
    make_run(tmp_path, ["0,0,-9\n"])
    with zipfile.ZipFile(pack(tmp_path, RUN, 8, tmp_path / "out.zip")) as bundle:
        names = bundle.namelist()
    assert f"models/size_08/{RUN}/gen_001/weights.pt" in names
    assert f"results/size_08/{RUN}/training_log.csv" in names
    assert not any("checkpoint" in name for name in names)
