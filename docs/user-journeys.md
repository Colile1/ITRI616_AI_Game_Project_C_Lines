# Who this is for

## People

**Thandi, technical recruiter.** Has 40 profiles to get through and three minutes for this one, often on a phone. Wants proof that the candidate can finish something. Gives up at a login screen, an install step or a slow page.

**Sipho, senior developer on the interview panel.** Opens the link, then the code. Looks for one decision worth asking about, and for claims that do not hold up.

## Journey 1: a first game (Thandi)

| Step | Does | Sees | What could go wrong | How the site handles it |
|---|---|---|---|---|
| 1 | Opens the link | The board, ready to play | Has to register or choose settings first | No account; sensible defaults |
| 2 | Reads one line | What the goal is | Rules are long | One sentence, with full rules a click away |
| 3 | Taps a cell | Her piece, then a reply | The page freezes while the AI thinks | The AI runs in a background thread |
| 4 | Gets stuck | A suggested cell | Feels lost | Hint and Undo |
| 5 | Finishes | The result and her record | Nothing to do next | New game, another opponent, or copy a link |

**Worked if:** the first move is played within 15 seconds of opening the link.

## Journey 2: is this real? (Sipho)

| Step | Does | Sees | What could go wrong | How the site handles it |
|---|---|---|---|---|
| 1 | Switches on "Show what the network sees" | A value for every cell | Thinks the AI is a script | The values change with every move |
| 2 | Opens "How the AI learned" | Strength table and curves | Finds inflated claims | Ranges, method and limits are on the page |
| 3 | Opens the source | README, tests, passing checks | Cannot find the interesting part | README links to the decisions |

**Worked if:** he can name one technical decision and one limitation.

## Journey 3: a shared game

| Step | Does | Sees | What could go wrong | How the site handles it |
|---|---|---|---|---|
| 1 | Opens a friend's link | The final position | The link was cut off | Says so and starts a new game |
| 2 | Steps back through the moves | Each position | Loses their place | Move counter |
| 3 | Presses "Play from here" | Their turn, or the AI's | | |

**Worked if:** they take over from a position and play a move.

## Added in plan 001: everyday players

**Lerato, commuter.** Has five minutes on a train and a patchy connection. Wants something short, and to pick up where she stopped.

**Musa and Anele, friends in different cities.** Chat all day. Want to play each other without installing an account-based app.

| Journey | Path | Worked if |
|---|---|---|
| A puzzle on the train | Opens the installed game, solves the puzzle, copies the result to a chat | It works offline and takes under two minutes |
| An interrupted game | Closes the page halfway, comes back later | The same position is waiting |
| A game between friends | One moves and sends a link, the other opens it, moves and sends one back | Neither of them needs instructions beyond the page |
| Learning from a loss | Loses, opens the review, sees the better move, plays on from there | They can say what they would do differently |
