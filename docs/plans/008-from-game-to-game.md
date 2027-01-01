# Plan 008: from one game to the next

Started 1 January 2027.

## The aim

Someone who finishes a game should want the next one, and a new release should never get in the way. The ideas come from playing the live site as a newcomer on a laptop and at phone size.

## Steps

| Step | What was wrong | What changes | Finished when | Status |
|---|---|---|---|---|
| 1 | On a 1366 x 768 laptop a newcomer could not see rows 7 and 8 | The welcome moves beside the board, and the board leaves room for what is above it | A test sees the last cell without scrolling | Built |
| 2 | A points game takes 64 moves and never said how many were left | "40 cells left" below the scores | Unit test | Built |
| 3 | A finished game said only "You won." | The score in the result, and a button to the next opponent who is not beaten yet | A test wins a game and goes on to the next opponent | Built |
| 4 | Just after a release, a browser could combine a new page with older code | Each release is saved and used as a whole | A test holds two releases side by side and never sees a mix | Built |

## How a release reaches people

1. Publishing writes the commit into `web/sw.js`.
2. The browser of a returning visitor notices the change and fetches the whole release in the background. If one file fails, nothing is replaced.
3. The next page they open uses the new release. Pages come from the device, so they also open faster.

The price: a returning visitor sees a new release one page later than before. The opponents' networks are kept between releases, so they are not downloaded again.

## Left out for now

| Idea | Reason |
|---|---|
| Suggesting an easier opponent after losses | It can feel like an insult. Watch real players first |
| A shorter points game on a smaller board | The networks were trained on 8 x 8 only |
