# Change log

What changed, why, how and how it was checked. Newest first. Entries are added and not rewritten. Plans are in [plans](plans/README.md).

## 1 January 2027: from one game to the next

- **Why:** playing as a newcomer showed that the board did not fit on a laptop screen, a points game never said how long it would last, and a win led nowhere. Also, just after a release a browser could combine a new page with older code. Plan 008.
- **What:** the whole board fits at 1366 x 768. The number of empty cells is below the scores. The result includes the score, and a win offers the next opponent who is not beaten yet.
- **Releases:** the offline copy is now saved and used one whole release at a time. Pages open from the device, and the opponents' networks are kept between releases.
- **How:** `web/js/ui/ladder.js`, `web/js/ui/panel.js` and `web/sw.js`. Publishing writes the commit into `web/sw.js`.
- **Checked:** tests for each point, including two releases side by side and a release with a file missing.
- **Limits:** a returning visitor sees a new release one page later than before.

## 1 January 2027: buttons wait until the page works

- **Why:** the first automatic visit to the live site pressed "Show the move" on the daily puzzle before the page's code had arrived, and nothing happened. A person on a slow connection would see the same. Tests on a computer's own files were too fast to notice.
- **What:** buttons and fields start switched off on every page, and the page switches them on when they all work.
- **How:** `controlsReady` in `web/js/common.js`.
- **Checked:** one test refuses a button that is switched on too early. Another holds back the puzzle file and waits for the button.

## 1 January 2027: from prototype to product

- **Why:** a stranger had to read the rules first, nobody had tried the site in Safari, and a school or company could not find out who makes it or what happens to data. Plan 007.
- **For players:** a lesson of four exercises, offered on the first visit. Quiet sounds, off until switched on. Ways onward below the board.
- **For trust:** an About page with contact, version, terms and answers for schools and companies. A Privacy page in plain words. Forms for problems and ideas, and a security policy.
- **For safety:** every page tells the browser to refuse code and files from anywhere else.
- **For quality:** each change is tested in the engines of Chrome, Firefox and Safari and at two phone sizes. Every page is checked for accessibility in a light and a dark look. Lighthouse sets lower limits for speed, accessibility, good practice and search. A failure stops publishing. A test visits the live site every day.
- **Also fixed:** pages no longer jump while they load. On a phone the strength table could not be scrolled with a keyboard. The Planner drops hopeless moves earlier and is about a quarter faster, with the same moves in 511 of 511 positions.
- **Measured:** Lighthouse gives 100 for accessibility, good practice and search on six pages, and for speed 95 on the Play page and 100 on the others. The first measurement gave 77 to 80 for speed on four pages.
- **Limits:** the terms and privacy page were not written by a lawyer. No person who uses a screen reader has tried the site, and no real phone has been used. Contact needs a GitHub account.

## 1 January 2027: your progress, and a way to move it

- **Why:** results lived in one browser, with no overview and no way to another device. Accounts would need a server and personal data, so a link comes first. Plan 005.
- **What:** a page called Your progress. It shows results against every opponent and who to beat next, the last four weeks of puzzles, a private link and QR code for another device, and a button that deletes everything.
- **How:** `web/js/ui/transfer.js` packs the progress into the part of the link after the `#`, which browsers do not send to the server. Adding keeps the longer record for each opponent and the better result for each puzzle, so a link can be opened twice without counting twice. `web/js/ui/qr.js` draws the QR code without an outside library.
- **Checked:** cut and altered links are refused. All 25 QR sizes were read back by an independent program. Moving, pasting and deleting run as an automatic test with two separate browsers.
- **Limits:** it copies once and does not keep devices in step. Not yet tried with a real phone camera.
- **Also:** `npm start` no longer needs Python. [Plan 006](plans/006-optional-accounts.md) describes accounts, for when they become necessary.

## 1 January 2027: a stronger Planner, without the network

- **Why:** plan 004 asked whether the Scholar could help the Planner, the strongest points opponent, by suggesting moves or by choosing between equally good ones.
- **Result:** its suggestions made the Planner weaker. Choosing between equals, it won 63.5% of 400 games against the Planner, but the one-line rule "take the most central cell" won 67.5%, and the two were level against each other. The network gets no credit.
- **What:** the Planner now settles ties by the centre alone. Before, it took the cell worth more points at that moment, which its search had already counted. Hints use the same search, so they improve too. The learning page reports the finding.
- **How:** `mostCentral` and `bestOf` in `web/js/ai/planner.js`. `bestOf` also drops hopeless moves early, which makes it about 8% faster.
- **How it was tested:** `scripts/duel.mjs` starts each game with four random moves and plays it twice with sides swapped. What each result would mean was written first, and the final test used starts the first test had not. [The plan and its result](plans/004-network-guides-a-search.md).
- **Checked:** dropping moves early gave the same move in 1,018 of 1,018 positions. 72 website tests pass. The final test was repeated on the finished code with identical numbers.
- **Tournament:** the Planner now wins 100% against the line builder (was 99.5%) and 99% against the score counter (was 100%). Both differences are within chance. These rivals are too weak to show the improvement.
- **Limits:** one network, asked once per move. The review page still uses its own, older way to name one of several equal moves.

## 1 January 2027: the retrained network plays, and did not fix the weakness

- **Why:** the old points network won nothing against a player that counts points. Plan 002 asked whether training without the known faults would change that. Steps 7 and 8.
- **Result:** in the website's tournament the new network wins 70% against the line builder (the old one 27%) and 1% against the score counter (the old one 0%). The limits written before the run call this "did not fix it".
- **What:** the new network is an opponent, the Scholar, at level 3. The Calculator, Partnership and Planner moved up one level. Records and links from before still work. "Show what the network sees" in the points game now uses the Scholar, except against an opponent with its own network. The learning page shows the new run, with its flat line against the score counter.
- **How:** the browser reads networks with 10 or 12 input layers (`web/js/ai/encoding.js`). `.github/workflows/export.yml` turns a finished training run into the files the website needs, so 80 MB need not be downloaded.
- **Fair choice:** the published version is the one the run itself judged best, at game 1,750. It was not picked by its tournament score.
- **Checked:** 60 positions for each kind of network give the same inputs and outputs in Python and JavaScript. The old networks are unchanged.
- **Limits:** one run with one seed. The small website version picks the same move as the original in 91% of positions, less than the older networks (96.5% to 100%).

## 1 January 2027: names no longer break in the score box

- **Why:** on the live site, "Apprentice" was split over two lines at some window widths.
- **What:** the name now stands above the score at every size, as it already did on phones.
- **Checked:** the longest name with a large score at five widths from 360 to 1366 pixels. The rest of the live site was checked too: all eight themes, every page and a first move.

## 1 January 2027: a calmer game screen

- **Why:** changing the opponent threw the game away, the board did not show what scored, and all choices stayed on screen during play. Plan 003, steps 6 to 8.
- **What:**
  - An unfinished game that is replaced can be brought back with one press, also after closing the page.
  - The choices disappear after the first move and return with a new game. Helpers, the move list and the game link share one box, which starts closed on a phone.
  - The lines scored by the last move of each side light up, with the points beside the score.
  - A finished game offers Play again, Review and Change opponent.
  - On a phone the turn and score are above the board. The board is as large as the screen allows on a computer.
- **How:** `gains`, `started` and `continues` in `web/js/ui/game.js`, and `keepOldGame` and `bringBack` in `web/js/play.js`.
- **Also fixed:** opening a damaged link used to wipe the saved game. It now shows a message and leaves the game alone.
- **Checked:** five new tests, and a played-through session at phone and desktop sizes: replace a game, reload, bring it back, open a friend's link and a damaged one, score, lose, change opponent. On a 390 by 664 pixel screen the board ends at pixel 562, so it fits, and it does not move after the first move.
- **Limit:** only one replaced game is kept, the latest. Tried in a Chromium browser only.

## 1 January 2027: choose your own look

- **Why:** everybody had the same white board. People like a board that is theirs, and a bright white page is tiring in the evening. Plan 003, steps 3 to 5.
- **What:** a Look button on every page. It offers Classic, Black and white, Green, Wood, Glass, Midnight, Marble and Ocean. Make your own mixes 8 boards, 8 sets of pieces and 4 page colours. Classic stays the default.
- **How:** a look is three names, for example board "wood", pieces "glass" and page "dark". `web/js/look-boot.js` puts them on the page before anything is drawn, so the old look never flashes. The panel is `web/js/ui/look-panel.js`. Wood grain and marble veins are two drawings of less than half a kilobyte each, made for this project.
- **Changed after looking at it:** the first wood grain was too busy behind the pieces, and lighter maple was needed for blue pieces to stand out on it.
- **Checked:** every mix by the contrast test. For Wood and Marble, the typical shade of each cell was also measured on screenshots, because the test only knows the plain colours. All eight themes were looked at, as were the dark and warm pages, a phone-sized screen and use by keyboard alone.
- **Limit:** a few dark streaks in the wood grain fall below the minimum contrast for blue pieces, though the cells as a whole do not. It has not been tried on a real phone.

## 1 January 2027: ready for themes

- **Why:** players will be able to choose how their board looks. Colours were spread over seven files, and the pieces were called "blue disc" and "black ring", which is wrong in any other theme. Plan 003, steps 1 and 2.
- **What:** every colour has a name in one file, `web/css/looks.css`, which already holds eight boards, eight sets of pieces and three page colours. Nobody can choose them yet. Pieces are called "disc" and "ring". The winning cell has a solid outline, the cell to block a dashed one and a hint a dotted one.
- **Also fixed:** a cell that both wins and blocks was marked as a block. It now shows the win.
- **How:** each piece and mark has a thin rim in the opposite shade, so it can be seen on any cell.
- **Checked:** `tests/web/looks.test.mjs` tries every set of pieces and every mark on every board, and all text on every page colour. It also fails if a fixed colour returns to the code. Old and new pages were compared in screenshots: only the names, the marks and the shade of some links changed.

## 1 January 2027: the full training run moves to GitHub

- **Why:** the pilot showed that GitHub's free machines are fast enough: about 3,300 games an hour, so 10,000 games should take about 3 hours. No browser tab has to stay open, as it would in Colab. Plan 002, step 7.
- **What:** a "Full training" job, started by hand, with the same settings as the notebook.
- **How:** `.github/workflows/train.yml` uses `scripts/colab_session.py`. It stops itself before GitHub's 6-hour limit, saves its files either way, and can continue a stopped run.
- **Limit:** continuing a stopped run on GitHub has not been tried.

## 31 December 2026: ready to retrain the points network

- **Why:** the published points network beats no player that counts points. Repairing the practice opponent was not enough, because more was wrong. Plan 002, steps 1 to 6.
- **Found:** two of the network's ten input layers had the same fault as the old practice opponent. After the first four in a row they marked every empty cell.
- **What:** corrected input layers (12 instead of 10), practice against the player that counts points, a fairer choice of the best version, and runs that can be stopped and continued. A new notebook needs only "Run all".
- **How:** `src/game/encoding.py`, `src/training/practice.py`, `src/training/checkpoint.py`, and `scripts/colab_session.py` with `notebooks/colab_train_points.ipynb`. The old ten layers are unchanged, so published networks still work.
- **Judging:** the best version is chosen by wins against the points player, then by points margin, so a smaller defeat counts as progress. Test games no longer include random exploring moves, so new win rates cannot be compared with older logs.
- **Pilot:** 1,000 games per setting, each run once.

| Input layers | Games against the points player | Points margin, start to end | Wins against the line builder at the end |
|---|---|---|---|
| 10 (old) | 30% | -15.3 to -5.4 | 53% |
| 12 (new) | 30% | -12.5 to -5.8 | 63% |
| 12 (new) | 60% | -12.5 to -7.7 | 44% |

- **Choice:** 12 layers and 30% for the full run. The pilot does not show that the new layers help: the first two rows are too close to tell apart. They were chosen because the old ones are known to be wrong. They also take about twice as long to train.
- **Checked:** the notebook's cells were run on a laptop with a small version of the training: cut off in the middle, continued on an empty machine, and run again after finishing. It has not been run in Colab itself.
- **Limit:** practice positions are not saved, so a continued run starts with an empty memory and may dip for a short while. The best version is kept.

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
