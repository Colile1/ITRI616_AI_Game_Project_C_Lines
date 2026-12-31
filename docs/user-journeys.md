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
