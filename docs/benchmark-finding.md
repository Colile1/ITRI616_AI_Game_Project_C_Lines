# The benchmark that made the AI look better than it was

**In one line:** the points-mode networks were trained and scored against a rule-based player that stopped playing properly halfway through each game, so their reported 100% win rate does not mean what it seemed to.

## What the logs said

`run_pts_002` reported a 100% win rate against the rule-based player after 10,000 games, and 100% against the alpha-beta benchmark.

## How the problem showed up

The browser version has its own rule-based players, written from scratch. Measured against those, the same network won about a quarter of its games instead of all of them. Either the port was wrong or the original test was.

The port was ruled out first: the rules, network inputs and network outputs match Python on 60 exported positions. Then the original Python code was run again with three opponents, 10 games each:

| Opponent | Network wins | Share of the opponent's moves that were simply the first empty cell |
|---|---|---|
| Original rule-based player | 10 of 10 | 84% |
| Same player, with the check below fixed | 2 of 10 | 9% |
| Player that counts points | 0 of 10 | 5% |

## The cause

`HeuristicAgent` looks for a winning move by placing a piece and asking "is there a four in a row anywhere on the board?" That is correct in first-to-four, where the game ends at the first four. In points mode play continues, so after the first four the answer is always yes. Every move looks like a win, and the player takes the first empty cell for the rest of the game.

`AlphaBetaAgent` asks the same whole-board question, so it has the same fault in points mode.

## What this changes

- First-to-four results are not affected: the game ends at the first four, so the check is right.
- Points-mode win rates against the heuristic and alpha-beta players, and difficulty names based on them, overstate strength.
- The networks did learn. They beat random play almost every time. They learned to beat the opponent they were given.

## A second check: does the network add anything?

A combined player, where the score counter finds the richest cells and the network chooses between them, won 91% of 200 games against the score counter alone. That looked like proof that training paid off, so the network was swapped for simpler ways of choosing:

| How equal cells are chosen | Win rate against the score counter | Games |
|---|---|---|
| At random (the score counter itself) | 52% | 200 |
| Network after 1,000 training games | 86% | 42 |
| Network after 10,000 training games | 91% | 200 |
| Closest to the centre | 96% | 100 |
| Furthest from the centre | 4% | 100 |

The network did learn something real: central cells keep more lines open. A one-line rule says the same thing at least as well, so the site does not claim more than that.

## What was done

- The website uses new strength figures from `scripts/ladder.mjs`, against rivals without the fault.
- The Python players were left as they were, so the submitted coursework results can still be reproduced.

## What to do next

1. In both players, check only the lines through the newly placed piece.
2. Retrain points mode against `PointsHeuristicAgent`, which already exists and plays for points.
3. Add a test that no benchmark player takes the first empty cell for most of a game.

## The lesson

A perfect score against a benchmark is a reason to inspect the benchmark. Watching one full game would have shown the problem.
