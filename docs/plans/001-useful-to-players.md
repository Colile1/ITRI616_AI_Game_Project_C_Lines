# Plan 001: a game people come back to

Started 31 December 2026.

## The question

What would make C_lines useful to an ordinary person, and not only something to look at once?

## What is missing today

| A person who | Meets this problem |
|---|---|
| Is interrupted halfway through a game | Closing the page loses the game |
| Wants to play a friend | They have to sit at the same screen |
| Has two minutes to spare | There is nothing short to play, and no reason to come back tomorrow |
| Keeps losing | The game says "You lost" but not where it went wrong |

## What will be built

In this order, because each step is useful alone and the later ones reuse the earlier ones.

| Step | What | Why it is worth doing | Finished when | Status |
|---|---|---|---|---|
| 1 | Carry on where you left off | Cheapest fix for the most common annoyance on a phone | Closing and reopening the page brings the game back | To do |
| 2 | Play a friend by link | Two people can play from anywhere, through any chat app, with no account | Two separate browsers finish a game by passing links | To do |
| 3 | Game review | Turns a loss into a lesson, which is what makes a practice partner useful | After a game, the costliest move is shown with a better one | To do |
| 4 | Daily puzzle | A two-minute reason to return, the same for everyone, so it can be compared with friends | Every puzzle is proven to have exactly one winning first move | To do |

## Decisions

**No server.** Playing by link means each player sends the next link by hand. That is slower than live play, but it stays free, keeps games private and has nothing to maintain or moderate.

**Explain with calculation, not with the network.** The review compares moves using the search and planning players. They are stronger than the networks, and their reasons can be stated in points or in forced wins.

**Prove every puzzle.** A puzzle with a second solution, or none, loses trust at once. Puzzles are generated and checked by a program, saved in a file and checked again by the tests.

**Ordinary words.** No ratings or jargon in any of these screens.

## Left out on purpose

| Idea | Reason |
|---|---|
| Live online play, accounts, leaderboard | Need a server, moderation and stored personal data |
| Retraining the networks | Days of computing, and the strongest opponents already come from calculation |
| Larger boards | No opponent is ready for them |

## How to tell whether it worked

The site collects no usage data, so this needs people. Ask five to play for ten minutes without help, and watch. Write down where they stop, and whether anyone opens the puzzle the next day without being asked. Those notes start plan 002.
