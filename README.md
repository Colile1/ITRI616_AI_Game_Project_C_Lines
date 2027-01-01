# C_lines

**[Play it in your browser](https://colile1.github.io/c-lines/)** · no install, no account

[![CI](https://github.com/Colile1/c-lines/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Colile1/c-lines/actions/workflows/ci.yml)

A line-building board game played against a neural network that learned by playing itself. The network was trained in PyTorch and runs entirely in the visitor's browser, in plain JavaScript.

![The Play page in the Wood theme](web/images/preview.png)

## The problem

I invented a board game and trained a neural network to play it. The first version was a Python desktop app: playing it meant installing PyTorch and downloading a very large repository, so in practice nobody could try it.

The goal of this version is one link that anyone can open on a phone and play within seconds, at no running cost.

## What you can do

- Play two modes against nine opponents, or against someone next to you
- Switch on **Show what the network sees** to get its rating of every cell
- Choose a look: wood, glass, marble, green, black and white and more, or mix your own board, pieces and page
- Solve a [daily puzzle](https://colile1.github.io/c-lines/puzzle.html): one move forces the win, and only one
- Play a friend on another device by sending a link back and forth
- Learn the game in four short exercises, without reading the rules
- See your results on one page and move them to another device with a link or QR code, without an account
- Review a finished game: see the moves that cost you most, and replay from there
- Ask for a hint, take back moves, and carry on an unfinished game later
- Install it on a phone or computer and play without a connection

The visitors it was designed for are described in [user journeys](docs/user-journeys.md).

## How it works

```mermaid
flowchart LR
    A[Self-play training<br>Python, PyTorch] --> B[Snapshots]
    B --> C[Exporter<br>8-bit weights]
    C --> D[Static site<br>GitHub Pages]
    A --> E[Golden positions]
    E --> F[JavaScript tests]
    D --> F
    D --> G[Browser<br>page and AI thread]
```

The board becomes ten or twelve 8 x 8 grids, a small residual network gives every cell a value, and the AI plays the best legal one. The [learning page](https://colile1.github.io/c-lines/learned.html) shows the training curves and the measured strength of each opponent.

## Decisions worth asking about

**Run the network in the browser, not on a server.** Free servers sleep when idle and would make the first visitor wait. A static site is always awake, costs nothing and keeps games private. The cost is that weights must be small, so they are stored as 8-bit integers: 832 KB instead of 3.4 MB. Over 400 test positions the small networks chose the same move as the originals 91% to 100% of the time.

**Write the forward pass by hand.** A general runtime is a download of several megabytes for one small network. The [replacement](web/js/ai/network.js) is 120 lines with no dependencies.

**Test the port against the original.** The rules now exist in two languages. Python exports 60 positions with its scores, results, network inputs and outputs, and [the JavaScript must reproduce them](tests/web/golden.test.mjs) on every push.

**Distrust a perfect score.** Training logs said the points network won 100% of games against the rule-based player. New measurements said about a quarter. The original player had a fault that made it stop playing halfway through each game. It is now fixed, and tests check that the practice opponents keep playing. A second check showed that a one-line rule could match the network's best contribution. [How both were found, and what they change](docs/benchmark-finding.md).

**Say what a result means before seeing it.** After repairing the training I wrote down what each outcome would mean, then trained for 10,000 games. The new network wins 70% against the rule-based line builder, up from 27%, but 1% against a player that counts points. By the limits set beforehand, retraining did not fix the main weakness, and the site says so. [The plan and its result](docs/plans/002-retrain-points.md).

**Compare with the simplest rule that could work.** Letting the network settle ties for the search opponent won 63.5% of 400 games, which looked like success. The one-line rule "take the most central cell" won 67.5%. The rule went in and the network stayed out. [The plan and its result](docs/plans/004-network-guides-a-search.md).

**Prove the puzzles, do not trust them.** A generator keeps only positions with exactly one winning first move, and the tests prove all 366 again on every push. The [solver](web/js/ai/solver.js) behind it is itself compared with a slow brute-force check.

**Let two people play without a server.** The whole game fits in a link, so friends pass links through any chat app. It is slower than live play, but it is free, private and needs no upkeep.

**Limit the search by positions, not seconds.** The search opponent stops after a fixed number of positions, so it plays the same on a slow phone as on a fast laptop, and results can be repeated.

## Limits

- The networks alone are beatable. The strongest opponents use calculation, and the site says which is which.
- Starting first is a large advantage in first-to-four.
- Progress is stored in the browser. It moves to another device by link, and does not stay in step afterwards.

## What I would build next

Watch real people play, and train the first-to-four network against an opponent that looks ahead. What is planned, and why each change was made, is in [plans](docs/plans/README.md) and the [change log](docs/changelog.md).

## Run it yourself

```bash
npm start     # serves the site at http://localhost:8000 (needs Node 22)
npm test      # needs Node 22, installs nothing
npm install && npx playwright install && npm run test:browser   # every page in real browsers
```

Training, the desktop app and the evaluation tools are covered in the [Python guide](docs/training.md).

| Folder | Contents |
|---|---|
| `web/` | The website: `js/engine` rules, `js/ai` network and search, `js/ui` page pieces |
| `src/` | Python engine, agents, training and desktop app |
| `scripts/` | Exporter, strength tournament, evaluation tools |
| `tests/` | Python tests, and `tests/web` for the browser code |
| `models/`, `results/` | Training snapshots, logs and analysis |

## Licence

Copyright © 2026 Colile Sibanda. All rights reserved. You are welcome to play the game and read the code. Reusing any of it, including the trained networks, needs my permission. See [LICENSE](LICENSE).

Built by Colile Sibanda. Also by me: [Pipeline Lab](https://colile1.github.io/pipeline-lab/), which tests which data preparation steps actually help a model.
