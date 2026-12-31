# Plan 003: a board you want to look at

Started 31 December 2026.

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
| Changes the opponent halfway through a game | The game is thrown away without a question |
| Finishes a game | The result is one line of text, and the next step is hard to find |

## The themes

A **Look** button at the top of every page opens a panel of small sample boards. Choosing one changes the page at once. The choice is remembered on the device.

| Theme | Board | Pieces | Page | Lowest contrast |
|---|---|---|---|---|
| Classic (the default) | White, thin lines, as now | Blue and black | Light | 4.5 |
| Black and white | White and pale grey | Black and dark grey | Light | 5.0 |
| Green | Cream and soft green | Dark green and rust | Light | 4.0 |
| Wood | Maple and oak, with grain | Walnut and dark red | Light, warm | 4.2 |
| Glass | See-through blue panes | Pale blue and amber, with a shine | Dark | 5.8 |
| Midnight | Two dark greys | Soft blue and gold | Dark | 6.1 |
| Marble | White and grey, with veins | Slate and bronze | Light | 5.2 |
| Ocean | Pale and mid blue | Navy and dark red | Light | 4.9 |

"Lowest contrast" compares each piece with each cell colour, using the first choice of colours. The usual minimum for shapes is 3. The colours may still change, but a theme below 3 is not published.

Below the samples, **Make your own** lets a player mix three choices: board, pieces, and page (light, dark, or the same as the device). Any mix that is too hard to see is not offered.

## What will be built

In this order. Steps 1 to 5 deliver the themes, and each step can go live alone.

| Step | What | Why it is worth doing | Finished when | Status |
|---|---|---|---|---|
| 1 | Give every colour a name in one place | A theme can then change all of them. Some are now fixed inside the code | The site looks the same as before in screenshots of all pages, and no colour is left outside the theme files | To do |
| 2 | Stop relying on colour | "Blue disc" and "green outline" are wrong as soon as the colours change | Pieces are named by shape, and the win, block and hint marks differ by line style as well as colour | To do |
| 3 | The Look panel, with Classic, Black and white, Green and Ocean | The first real choice, using plain colours only | A choice applies at once, is kept after a reload, works on every page and offline, and the old look never flashes first | To do |
| 4 | Dark pages, with Midnight | Comfortable in the evening | Every page is readable in the dark, including the charts, menus and messages | To do |
| 5 | Wood, Marble and Glass, then Make your own | The themes with the most character | The textures are clear on a phone, add less than 100 KB in total, and do not slow a move | To do |
| 6 | Protect a game in progress | Losing a game to one wrong tap is the worst fault in the present interface | Changing the game, opponent or starter during a game, or pressing New game, asks first | To do |
| 7 | A calmer play screen | Setting up and playing are different moments, but all controls show all the time | During a game only the board, score and game buttons show. On a 390-pixel-wide phone, the board, turn and score fit without scrolling | To do |
| 8 | Show what happened | Scoring should be visible, and a finished game should lead somewhere | The scoring line lights up with its points. The end of a game shows the result with Play again, Review and Change opponent | To do |

## How it will work

| Part | Where |
|---|---|
| The colours and textures of each theme | `web/css/looks.css`, new |
| Theme names, and saving the choice | `web/js/ui/looks.js`, new, using `web/js/ui/storage.js` |
| Applying the choice before the page is drawn | A small script at the top of every page |
| The panel | `web/js/ui/look-panel.js`, new, usable by keyboard and screen reader |
| Two shades of cell | `web/js/ui/board-view.js` |

These places have fixed colours or colour words today, and would break without a warning:

| Place | Problem |
|---|---|
| `web/js/ui/board-view.js` | "What the network sees" paints a fixed blue over the cell |
| `web/js/charts.js`, `web/js/ui/line-chart.js` | Fixed line colours, some too faint on a dark page |
| `web/js/ui/panel.js`, `web/js/ui/friend.js`, `web/js/puzzle-page.js` | Pieces are called "blue disc" and "black ring" |
| `web/js/play.js` | Explains the marks as "green outline" and "red outline" |
| `web/css/game.css` | The win and hint marks fall below a contrast of 3 on Green. On Midnight, all three marks do |

## Decisions

**Classic stays the default.** Nobody's board changes until they ask for it.

**Shape carries the meaning.** One player is always a solid disc and the other always a ring, in every theme. This helps colour-blind players. It also matters for games by link, because two friends may be looking at different themes.

**A look belongs to the device.** It is not put into game links, so opening a friend's link does not change your board.

**Textures are made for this project.** They are small drawings kept in the repository. There is nothing to license, and they work offline.

**Only looks change.** The rules, opponents and saved games stay as they are.

## How it will be checked

- A test reads the theme file and fails if any piece or mark has a contrast below 3, or any text below 4.5.
- A test fails if a theme in the list is missing a colour, or if a new file is missing from the offline list.
- An unknown or damaged saved choice falls back to Classic.
- Screenshots of every page in every theme, on a wide screen and at 390 pixels, are looked at before each step goes live.
- Textures and Glass are tried on a real phone. If Glass is slow, it loses its blur and keeps its colours.

## Left out on purpose

| Idea | Reason |
|---|---|
| A free colour picker | It makes unreadable boards easy. Make your own gives choice without that |
| Sounds | Worth trying later, but a separate choice from looks |
| 3D boards | Harder to read, and heavy on a phone |
| Themes for the desktop app | The website is what people use |
| Copies of chess.com's themes | The idea is shared, but the colours and drawings here are our own |

## How to tell whether it worked

Plan 001 already asks for five people to be watched while they play. Add two questions: did they find the Look button without help, and which theme did they keep?
