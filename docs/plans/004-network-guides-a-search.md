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
| 4 | Final test on new positions | The table above gives an answer | |
| 5 | Act on it: a new opponent or a published finding | It is on the website | |

## Left out

| Idea | Reason |
|---|---|
| Asking the network at every step of the search | Hundreds of questions a move: 10 seconds or more on a laptop, longer on a phone |
| The unused tree search in `src/agents/mcts_agent.py` | It asks the network at every step, for the same reason |
| First to four | Its network is much weaker, and its search player already wins every game against it |
| More training | One question at a time |
