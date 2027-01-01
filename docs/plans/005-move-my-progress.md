# Plan 005: move my progress to another device

Started 1 January 2027.

## The problem

Results, puzzle days and the chosen look live in one browser. A player who starts on a laptop and continues on a phone begins at zero. Accounts would solve this but need a server and personal data (see [plan 006](006-optional-accounts.md)).

## The idea

A "Your progress" page makes a private link, also shown as a QR code. Opening it on the other device shows what it contains and adds it after one press. The part with the progress comes after the `#`, which browsers do not send to the server.

## Rules for adding progress

| What | Rule | Why |
|---|---|---|
| Results per opponent | Keep the longer of the two records, never the sum | Opening a link twice, or moving back and forth, must not count games twice |
| Puzzles | Keep both. For the same puzzle, the better result | No solved day disappears |
| Unfinished game | Taken only when this device has room for it | Never throws away a game |
| Look | Taken only when none was chosen here | A choice on this device wins |

Adding never lowers a number, gives the same answer in either order, and can be repeated safely. Accounts could later use exactly the same rules.

## Steps

| Step | What | Finished when | Status |
|---|---|---|---|
| 1 | Pack progress into a short link and read it back | A year of puzzles fits in one QR code. Damaged or cut links are refused | Done |
| 2 | Add progress by the rules above | Tests cover twice, both orders and hostile input | Done |
| 3 | Draw the QR code without an outside library | An independent reader decodes every size | Done: all 25 sizes, zxing-cpp |
| 4 | The "Your progress" page: results, puzzles, moving, deleting | Works by keyboard and on a phone | Done at phone size. A real phone is still to be tried |
| 5 | Try it from one browser to another | The numbers arrive | Done, as an automatic test |

## Limits to tell players

- It copies once. The devices do not stay in step afterwards.
- Anyone with the link can copy that progress. It contains results only, no name.
- If different games were played on both devices, the shorter record is not added.
- On an iPhone, the installed game and Safari keep separate progress. The page has a box for pasting the link.
