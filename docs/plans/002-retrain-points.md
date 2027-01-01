# Plan 002: retrain the points network fairly

Started 31 December 2026.

## The question

The published points network wins about a quarter of its games against a simple line builder and none against a player that counts points. Can a network trained without the known faults do better?

## What was wrong with the old training

| Found | Effect | Evidence |
|---|---|---|
| The practice opponent stopped playing after the first four in a row | Easy wins taught little, and a 100% score hid the problem | [Benchmark finding](../benchmark-finding.md) |
| Two of the network's ten input layers had the same fault | After the first four, "cells that complete a four" marked every empty cell, so the network was partly blind for the rest of the game | `test_V03` in `tests/test_points_encoding.py` |
| Only about 10% of games were against a rule-based player | Most practice was against itself, which never showed it what counting points looks like | `game_log.csv` of `run_pts_002`: 973 of 10,000 |
| The "best" version was chosen by wins against the faulty player | The saved best may not have been the best | `src/training/train.py` before this plan |
| Evaluation games still included random exploring moves | Logged win rates mixed skill with chance | Same file |
| Stopping and resuming forgot the best score, the optimiser and the earlier opponents | A second session could overwrite the best version with a worse one | Happened in `run_ftf_004` |

The second row was not known when the benchmark finding was written. The third row corrects an impression it gave: the faulty opponent was a small part of the practice, so repairing it alone would not be enough.

## What will be done

| Step | What | Finished when | Status |
|---|---|---|---|
| 1 | Correct input layers, as a new 12-layer version | Fast code matches slow code; the old 10 layers are unchanged, so published networks still work | Done |
| 2 | Practise against the player that counts points | The share of such games can be set, and is respected | Done |
| 3 | Judge the best version by wins against that player, then by points margin | A smaller defeat counts as progress | Done |
| 4 | Safe resuming | A stopped run continues at the next evaluation point and keeps its best version | Done |
| 5 | A short pilot | The points margin against the teacher clearly improves within a few hundred games | Done: about -14 to -6 points in 1,000 games. See the [change log](../changelog.md) |
| 6 | A Colab notebook that needs only "Run all" | It starts, resumes and reports without editing | Done |
| 7 | The full run, `run_pts_006`, 10,000 games | The notebook says it is finished | Done on 1 January 2027, on GitHub instead of Colab |
| 8 | Publish the result | The network plays on the website and has a row in the strength table | Done: it is the Scholar, level 3 |

## How it will be judged

The website's tournament, unchanged: 200 games each against random moves, the line builder and the score counter. The old network's row stays in the table.

| Result against the score counter | What will be said |
|---|---|
| Below 10% | Retraining did not fix it, and the site says so |
| 10% to 50% | Clearly better than before, still weaker than counting |
| Above 50% | The network beats the rule it practised against |

These lines were written before the run, so the result cannot move them.

## Be careful with the claim

The new input layers include how many points each cell is worth. That makes the task easier, and it is a hand-made hint. "Learned from nothing" would be wrong for this network. The correct claim is that it learned how to use that information.

Several things change at once, so the run shows whether the whole package works, not which part mattered.

## Left out

| Idea | Reason |
|---|---|
| Bigger network | One thing at a time, and it would slow the website |
| Letting the network guide a search | Worth doing once the network is sound: plan 003 |

## Result

Added on 1 January 2027. Everything above was written before the run.

| 200 games each | Random moves | Line builder | Score counter |
|---|---|---|---|
| Strategist, the old network | 100% | 27% | 0% |
| Scholar, the new network | 100% | 70% | 1% |

**Retraining did not fix it.** That is the first row of the table under "How it will be judged". The network became much better at building lines, but it still loses to a player that counts points.

The best version came after 1,750 games. In the other 8,250 games, wins against the score counter stayed between 0% and 3%, and the average gap stayed around 5 points.

What this does not show: which of the changes helped against the line builder, or why progress stopped. There was one run with one seed.
