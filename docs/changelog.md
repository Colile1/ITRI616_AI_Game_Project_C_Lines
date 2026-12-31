# Change log

What changed, why, how and how it was checked. Newest first. Entries are added and not rewritten. Plans are in [plans](plans/README.md).

## 31 December 2026: daily puzzle

- **Why:** a full game takes a while and there was no reason to come back the next day. Plan 001, step 4.
- **What:** a new page with one puzzle a day, the same for everyone: find the move that forces four in a row. It keeps a run of days on the device, opens earlier puzzles, and copies a result that does not give the answer away.
- **How:** `scripts/make_puzzles.mjs` plays casual games and keeps positions where exactly one first move wins in two or three moves. It takes about a minute and a half and wrote 366 puzzles, a year's worth. After that they repeat, unless it is run again with a new `--seed`.
- **Checked:** the tests prove all 366 on every push: one winning first move, no faster win, and the answer always works in time.
- **Limit:** the day comes from the visitor's own clock, so someone can look ahead by changing it.

## 31 December 2026: game review

- **Why:** "You lost" teaches nothing. A practice partner is useful when it shows where the game went wrong. Plan 001, step 3.
- **What:** "Review this game" lists up to three costly moves, each with a better one. "Show me" opens the position, and "Play from here" lets the player try again.
- **How:** in first-to-four, a new solver (`web/js/ai/solver.js`) proves forced wins up to three moves ahead. In the points game, each move is compared with the best one the planner finds four moves ahead (`web/js/ai/review.js`).
- **Changed after testing it:** a player who drifted into a loss without one clear mistake was told nothing was wrong. The review now shows where the game slipped away and what the Searcher would have played.
- **Also changed:** games continued with "Play from here" no longer count in the record, because they start from a known position.
- **Checked:** the solver agrees with a slow brute-force check on 120 positions. Reviews took about a second or less in the browser.
- **Limit:** a win that needs more than three moves is not seen.

## 31 December 2026: play a friend by link

- **Why:** two people could only play on one screen. Plan 001, step 2.
- **What:** choose "A friend, by link", make a move and send the link. The friend's reply comes back as another link.
- **How:** the link holds the whole game (`web/js/ui/friend.js`), so there is no server and no account. Links now end in a fixed letter, because some chat apps trim punctuation from the end of a link. Older links still open.
- **Choices:** hints and the network's view are off against a friend, to keep it fair. A move can be taken back until it is sent.
- **Limit:** nothing stops a friend editing a link. That is acceptable between friends and would not be for a leaderboard.
- **Checked:** two separate browsers played a full game by passing links.

## 31 December 2026: carry on where you left off

- **Why:** closing the page lost the game, which happens all the time on a phone. Plan 001, step 1.
- **What:** an unfinished game comes back on the next visit. New game clears it.
- **How:** the same text used in shared links is saved in the browser after every move. Finished games are not kept, so a result cannot be counted twice.
- **Checked:** closed and reopened the page during a game; all pieces, the opponent and the turn came back.

## 31 December 2026: the short name, c-lines

- **Why:** the project is a product now, and its link is meant to be shared. The old name was a course code.
- **What:** the repository is `c-lines` and the game is at https://colile1.github.io/c-lines/. The assignment brief and the presentation script were taken out of the repository.
- **How:** renamed on GitHub, then every link on the site and in the documents was updated.
- **Cost:** the old game link stopped working. It was a few hours old and had not been shared.

## 31 December 2026: licence

- **Why:** the code is public so that it can be read and judged, but Colile keeps ownership.
- **What:** an "all rights reserved" notice in `LICENSE`, the README and the footer of every page.
- **Rejected:** MIT and similar licences, because they let anyone reuse the work. A private repository, because it would hide the code and the history from employers.

## 31 December 2026: install and play offline

- **Why:** a game people keep has to open on a train or with no data left.
- **What:** the site can be installed on a phone or computer, and works without a connection.
- **How:** `web/sw.js` saves the pages on the first visit. Each network is saved when it is first used, or all of them when the game is installed, so a casual visitor does not pay for a 2.5 MB download.
- **Checked:** full games against Planner and Tactician in a browser with the server switched off. A test fails if a new file is not saved for offline use.

## 31 December 2026: practice opponents repaired

- **Why:** in the points game the two Python opponents stopped playing properly after the first four in a row, which made the networks look unbeatable. The whole story is in [the benchmark finding](benchmark-finding.md).
- **What:** they look only at lines through the piece just placed, and the search player is told which game it is playing.
- **Checked:** new tests fail on the old code and pass on the new.
- **Not done:** the networks still learned from the old opponents. Retraining takes days of computing.

## 31 December 2026: first public website

- **Why:** the desktop app needed Python and a very large download, so nobody could try it.
- **What:** the game, eight opponents and the trained networks running in the browser. See the [implementation plan](implementation-plan.md).
