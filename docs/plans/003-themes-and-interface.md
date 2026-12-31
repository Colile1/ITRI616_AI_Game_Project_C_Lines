# Plan 003: a board you want to look at

Started 31 December 2026. Improved on 1 January 2027, before building began. The differences are listed near the end.

## The question

How can C_lines look and feel like a finished game, and let each player choose how their board looks, the way chess.com does?

This plan is for the website. The desktop app keeps its present look.

## What is missing today

| A person who | Meets this problem |
|---|---|
| Wants the board to feel like theirs | There is one look: white cells with thin grey lines |
| Plays in the evening | Every page is bright white |
| Follows a diagonal line | All cells look the same, so diagonals are hard to see |
| Scores in the points game | A number changes, but the board does not show which line scored |
| Changes the opponent halfway through a game | The game is thrown away without a question. Opening a friend's link does the same |
| Finishes a game | The result is one line of text, and the next step is hard to find |

## The themes

A **Look** button at the top of every page opens a panel of small sample boards. Choosing one changes the page at once. The choice is remembered on the device.

| Theme | Board | Pieces | Page |
|---|---|---|---|
| Classic (the default) | White, thin lines, as now | Blue and black | Light |
| Black and white | White and grey squares | Black and white | Light |
| Green | Cream and green | Dark green and rust | Light |
| Wood | Maple and oak, with grain | Walnut and dark red | Warm |
| Glass | Separate blue glass tiles | Pale blue and amber, with a shine | Dark |
| Midnight | Two dark greys | Soft blue and gold | Dark |
| Marble | White and grey, with veins | Slate and bronze | Light |
| Ocean | Pale and mid blue | Navy and dark red | Light |

Below the samples, **Make your own** lets a player mix three choices: board, pieces, and page (light, warm, dark, or the same as the device). With 8 boards, 8 sets of pieces and 4 pages, that is 256 combinations.

**Every combination must be readable.** Each piece has a thin rim in the opposite shade, dark pieces a light one and light pieces a dark one. Where the piece itself is hard to see, its rim is not. So no choice has to be blocked, and a test proves all of them.

## What will be built

In three releases. Each one goes live when its checks pass.

| Step | What | Why it is worth doing | Finished when | Status |
|---|---|---|---|---|
| | **Release A: ready for themes** | | | |
| 1 | Give every colour a name in one place | A theme can then change all of them. Some are now fixed inside the code | A test finds no fixed colour outside the theme files | To do |
| 2 | Stop relying on colour | "Blue disc" and "green outline" are wrong as soon as the colours change | Pieces are named by shape, and the win, block and hint marks differ by line style as well as colour | To do |
| | **Release B: the themes** | | | |
| 3 | The Look panel and all eight themes | The choice Colile asked for | A choice applies at once, is kept after a reload, works on every page and offline, and the old look never flashes first | To do |
| 4 | Dark and warm pages | Comfortable in the evening | Every page is readable on each, including the charts, menus and messages | To do |
| 5 | Make your own | People like a board that is theirs | Every combination passes the contrast test | To do |
| | **Release C: a better game screen** | | | |
| 6 | Never lose a game by accident | The worst fault in the present interface | After anything that replaces an unfinished game, one press brings it back | To do |
| 7 | A calmer play screen | Setting up and playing are different moments, but all controls show all the time | The setup choices disappear after the first move. On a 390 by 664 pixel screen, the board, turn and score fit without scrolling | To do |
| 8 | Show what happened | Scoring should be visible, and a finished game should lead somewhere | The lines scored by each side's last move light up, with the points. The end of a game offers Play again, Review and Change opponent | To do |

## How it will work

| Part | Where |
|---|---|
| The colours of each board, set of pieces and page | `web/css/looks.css`, new |
| Applying the saved choice before the page is drawn | `web/js/look-boot.js`, new, loaded first on every page |
| The list of themes, and reading the saved choice safely | `web/js/ui/looks.js`, new |
| The panel | `web/js/ui/look-panel.js`, new, usable by keyboard and screen reader |
| Wood grain and marble veins | `web/images/wood.svg`, `web/images/marble.svg`, new |

A theme is only three names: a board, a set of pieces and a page. Each name switches on its own group of colours. The sample boards in the panel use the same groups, so a sample cannot look different from the real board.

These places have fixed colours or colour words today, and would break without a warning:

| Place | Problem |
|---|---|
| `web/js/ui/board-view.js` | "What the network sees" paints a fixed blue over the cell |
| `web/js/charts.js`, `web/js/ui/line-chart.js` | Fixed line colours, some too faint on a dark page |
| `web/js/ui/panel.js`, `web/js/ui/friend.js`, `web/js/puzzle-page.js` | Pieces are called "blue disc" and "black ring" |
| `web/js/play.js` | Explains the marks as "green outline" and "red outline" |
| `web/css/game.css` | The win and hint marks fall below a contrast of 3 on Green. On Midnight, all three marks do |

## Decisions

**Classic stays the default.** Nobody's theme changes until they ask for it.

**Bring back, do not ask.** A question before every new game would bother the many people who meant it. A button that brings the old game back helps the few who did not, and it also covers opening a friend's link.

**Shape carries the meaning.** One player is always a solid disc and the other always a ring, in every theme. This helps colour-blind players. It also matters for games by link, because two friends may be looking at different themes.

**A look belongs to the device.** It is not put into game links, so opening a friend's link does not change your board.

**Textures are made for this project.** They are small drawings kept in the repository. There is nothing to license, and they work offline.

**Only looks change.** The rules, opponents and saved games stay as they are.

## How it will be checked

- A test reads the theme file and tries every set of pieces on every board. It fails if a piece or its rim has a contrast below 3 on any cell, including lit-up ones.
- The same test covers the win, block and hint marks (at least 3), and all text on every page colour (at least 4.5).
- A test fails if a theme is missing a colour, if a fixed colour returns to the code, or if a new file is missing from the offline list.
- An unknown or damaged saved choice falls back to Classic.
- Screenshots of the pages in every theme, on a wide screen and at phone size, are looked at before each release.
- A real phone still has to be tried by Colile.

## Left out on purpose

| Idea | Reason |
|---|---|
| A free colour picker | It makes unreadable boards easy. Make your own gives choice without that |
| Sounds | Worth trying later, but a separate choice from looks |
| 3D boards | Harder to read, and heavy on a phone |
| Themes for the desktop app | The website is what people use |
| Blur behind the Glass tiles | Slow on cheap phones, and the tiles look like glass without it |
| Copies of chess.com's themes | The idea is shared, but the colours and drawings here are our own |

## What the first draft got wrong

| First draft | Now | Why |
|---|---|---|
| Hide combinations that are hard to see | Rims make all of them readable | Blocked choices are confusing, and the list would need upkeep |
| Ask before throwing a game away | Bring it back afterwards | See Decisions |
| Glass may need a slow blur | No blur at all | The risk disappears |
| Light up the line that just scored | Light up the last move of both sides | The computer answers within a second, so the player's own line would vanish at once |
| Eight separate releases | Three | Half-finished stages, such as a dark theme with a white menu, never go live |

## How to tell whether it worked

Plan 001 already asks for five people to be watched while they play. Add two questions: did they find the Look button without help, and which theme did they keep?
