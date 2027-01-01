# Plan 004: let the network guide a search

Started 1 January 2027.

## The question

The Planner is the strongest opponent in the points game and has no neural network. It looks six moves ahead, but only at six cells per step, picked by a simple rule: the cells worth most points now, then the most central ones. When nothing scores yet, that rule is little more than "stay near the middle".

The Scholar has practised 1,750 games and may know good quiet moves that the rule misses. Is the Planner stronger when the network suggests moves and the search checks them?

## Three ways to combine them

The search is always the Planner's own: six moves ahead, six cells per step.

| Version | What the network does | Fair comparison |
|---|---|---|
| Swap | Its six favourite cells replace the rule's six | The Planner |
| Add | Its six favourites are checked as well as the rule's six | Wide: the rule picks twelve, so just as many are checked |
| Tie | It decides between moves the search finds equally good | The Planner, which takes the richest and most central |

The comparison matters. Checking twelve cells instead of six may help whoever suggests them, and that would say nothing about the network.

The network takes about 34 thousandths of a second per position on a laptop, as long as half a Planner move. It is therefore asked once per move, and not at every step of the search.

## How it will be measured

- Both players are nearly fixed programs, so the same start would give the same game again and again. Each game begins with four random moves, and every start is played twice with the sides swapped.
- A small first test picks the version. The final test uses other starting positions, so that a lucky version cannot carry its luck into the result.
- The final test has 400 games against the Planner and, for Add, 400 against Wide.

## What the result will mean

| Final result, with its 95% range | What will be done |
|---|---|
| Range wholly above 50% against the Planner and against its fair comparison | The network helps. The new player joins the site as the hardest opponent |
| Above 50% against the Planner but not against the fair comparison | More checking helps, the network does not. Wide may join the site, described without the network |
| Anything else | The network does not help. No new opponent, and the learning page says so |

These lines were written before the first test.

## First test

200 games each, from starts 0 to 99.

| Players | Result | 95% range |
|---|---|---|
| Swap against the Planner | 33.5% | 26.5% to 40.5% |
| Add against the Planner | 45.0% | 40.3% to 49.7% |
| Add against Wide | 53.5% | 48.4% to 58.6% |
| Tie against the Planner | 65.5% | 59.5% to 71.5% |
| Wide against the Planner | 45.5% | 40.7% to 50.3% |
| The Planner with eight cells per step against the Planner | 46.5% | 41.2% to 51.8% |

Tie goes to the final test. The network is poor at suggesting moves, but seems good at settling ties.

**Made stricter before the final test:** the Planner may simply settle ties badly, so that any other way would beat it. Tie must therefore also beat the same search that settles ties by the most central cell, and the one that settles them by chance. Its range must be wholly above 50% against all three.

## Steps

| Step | What | Finished when | Status |
|---|---|---|---|
| 1 | A script that plays two players from shared starting positions | A player against itself scores exactly 50% | Done |
| 2 | The three versions and Wide, outside the website code | Every move is legal | Done |
| 3 | First test | One version is chosen | Done: Tie |
| 4 | Final test on new positions | The table above gives an answer | Done: the network does not help |
| 5 | Act on it: a new opponent or a published finding | It is on the website | Built: a better Planner, and the finding on the learning page |

## Left out

| Idea | Reason |
|---|---|
| Asking the network at every step of the search | Hundreds of questions a move: 10 seconds or more on a laptop, longer on a phone |
| The unused tree search in `src/agents/mcts_agent.py` | It asks the network at every step, for the same reason |
| First to four | Its network is much weaker, and its search player already wins every game against it |
| More training | One question at a time |

## Result

400 games each, from starts 10000 to 10199. "Most central" and "by chance" are the Planner's search with that rule for ties.

| Players | Result | 95% range |
|---|---|---|
| Tie against the Planner | 63.5% | 59.3% to 67.7% |
| Tie against by chance | 79.3% | 75.6% to 82.9% |
| Tie against most central | 51.0% | 47.1% to 54.9% |
| Most central against the Planner | 67.5% | 63.5% to 71.5% |
| By chance against the Planner | 34.5% | 30.3% to 38.7% |

**The network does not help.** Tie beats the Planner, but so does a one-line rule, and the two are level against each other. By the limits above, no network opponent is added.

**Why it looked good:** the Planner settled ties badly. It took the cell worth more points now, although the search had already counted those points. When there is a tie to settle, the network takes one of the most central cells 87% of the time (1,024 of 1,177 ties), against 43% by chance. Practice taught it mostly the same rule.

**What changes instead:** the Planner now settles ties by the centre alone. It is stronger, needs no network file, and gives better hints.

**What this does not show:** whether a network could help when asked at every step of a search, or whether a better network could. One network was tried, on starts with four random moves.
