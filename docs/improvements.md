# Improvements, in priority order

What separates a finished school project from something a stranger can use and a recruiter can judge in three minutes. Status is as of 31 December 2026.

## Priority 1: nobody can use it without installing Python

| # | Improvement | Why it matters | Status |
|---|---|---|---|
| 1 | Play in the browser from one link | The desktop app needs Python, PyTorch and a 456 MB clone. Almost nobody will do that. | Done |
| 2 | Free hosting that never sleeps | Free servers pause when idle, so the first visitor waits up to a minute. A static site has nothing to pause. | Done |
| 3 | Prove the browser version matches the original | Two implementations of the same rules drift apart unless a test compares them. | Done |

## Priority 2: the claims have to hold up

| # | Improvement | Why it matters | Status |
|---|---|---|---|
| 4 | Measure every opponent against the same fixed rivals | Difficulty names came from tests against a faulty rule-based player, so they overstated strength. | Done |
| 5 | Say what the AI is bad at | The first-to-four network is weak on its own. Hiding that would not survive one interview question. | Done |
| 6 | Automated tests on every push | Shows the work is maintained, and stops a broken version going live. | Done |

## Priority 3: a first-time visitor has to understand it

| # | Improvement | Why it matters | Status |
|---|---|---|---|
| 7 | Show what the network is thinking | It is the most interesting part of the project and was invisible. | Done |
| 8 | Hints, undo, results record, shareable games | A reason to stay for a second game and to send it to someone. | Done |
| 9 | Phone, keyboard and screen reader support | Many people will open the link on a phone. | Done |
| 10 | Case-study README and a page on how the AI learned | Recruiters read these before any code. | Done |

## Priority 4: worth doing next

| # | Improvement | Why it matters | Effort |
|---|---|---|---|
| 11 | Repair the practice opponents and retrain points mode | The rule-based player stops playing after the first four in a row, so the networks learned to beat a broken opponent. See [the finding](benchmark-finding.md). | 1 day of work, then several days of compute |
| 12 | Train the first-to-four network against search | It loses every game to a three-move search. Training against one is the direct fix. | Several days of compute |
| 13 | Let the network guide a tree search | `src/agents/mcts_agent.py` exists but is unused. This is the usual way to turn a decent network into a strong player. | 2 to 3 days |
| 14 | Make first-to-four fair | Starting is a large advantage. A swap rule fixes it: one side places the opening, the other picks a colour. | 1 day, plus retraining |
| 15 | Shrink the repository | Training snapshots take 277 MB of the working copy. Moving them to a GitHub Release keeps downloads fast. Rewriting history needs care. | Half a day |
| 16 | Split `src/training/train.py` | It is 1,372 lines and hard to review. | 1 to 2 days |
| 17 | Install to the home screen and play offline | Needs a manifest and a small service worker. | Half a day |

## Priority 5: only if people use it

| # | Improvement | Why it waits |
|---|---|---|
| 18 | Online play between two people | Needs a server and moderation, which ends the free and zero-maintenance setup. |
| 19 | Public leaderboard | Needs accounts and protection against cheating. |
| 20 | Larger boards | No trained networks exist for 9 x 9 and above. |
