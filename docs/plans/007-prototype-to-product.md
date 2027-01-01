# Plan 007: from prototype to product

Started 1 January 2027.

## The aim

A stranger should trust the site, understand the game within a minute and have a reason to return. A company or school should find the answers it asks for: who is behind it, what happens to data, who can use it, and how it is kept working.

"Professional" is measured here, not claimed. Every row below has a check.

## What is missing today

| Gap | Why it matters |
|---|---|
| A new visitor lands on an empty board with a page of rules to read | Most people leave before the first line |
| The site is tested in one browser engine | Safari is the browser of every iPhone, and nobody has tried it |
| No page about privacy, terms or contact | The first thing a school or company looks for |
| No protection if a foreign script gets into a page | A usual finding in a security review |
| A broken site is noticed only when somebody complains | Nobody may complain; they leave |
| Accessibility was tried by hand, not proven | Required by many organisations, and right |
| Shared links and search results look plain | It is how people first meet the game |

## Steps

| Step | What | Finished when | Status |
|---|---|---|---|
| 1 | **Learn by playing:** four short exercises on a small position, one idea each | A new player scores, blocks and makes two lines at once without reading the rules | Built. Whether it teaches must be seen with real people |
| 2 | **A welcome that helps:** first-time visitors are offered the lesson, and the Play page leads on to the puzzle and progress | Shown once, easy to close, never in the way of a game | Done |
| 3 | **Sound:** quiet tones for a move, points and the end of a game. Off until switched on | No sound files. Remembered on the device | Done |
| 4 | **Trust:** an About page with contact, version and terms, and a Privacy page in plain words | Every statement is true today and can be checked in the code | Done |
| 5 | **Security:** each page allows only its own code and files | A test fails if a page loses the rule, and no browser reports a violation | Done |
| 6 | **Every browser:** automatic tests in the engines of Chrome, Firefox and Safari, and at Android and iPhone sizes | A failure stops publishing | Done |
| 7 | **Accessibility:** an automatic check (WCAG 2.2 AA rules) of every page, in a light and a dark look | No findings | Done: no findings |
| 8 | **Quality marks:** Google's Lighthouse on each change | At least 95 of 100 for accessibility, good practice and search, and 90 for speed on a simulated slow phone | Done: 100 everywhere, except 95 for speed on the Play page |
| 9 | **Being found:** page addresses, sharing card, game details for search engines, site map | Present on every page, by test | Done |
| 10 | **Watching the live site:** a test visit every day | GitHub emails the owner when it fails | Built. Starts once it is on the main branch |
| 11 | **Reports people can use:** forms for a problem and for an idea, and a way to report a security hole | Linked from the About page, with the version filled in | Done |

## Rules while building

- No tracking, no cookies, no outside fonts, scripts or images. This is a selling point, so a test protects it.
- Words for ordinary people. No feature may need the rules page.
- The game stays the first thing on the Play page.

## What only the owner can do

These decide whether it becomes a business, and no code replaces them.

| What | Why |
|---|---|
| Choose a name and web address | "C_lines" is hard to say and to search for. An own address such as a .com or .co.za also allows an own email address |
| Choose a public contact address | Today people can only write through GitHub, which needs an account |
| Have the terms and privacy page read by a lawyer | They are written in plain words by a non-lawyer |
| Watch five people play | No test shows where people get bored |
| Decide who pays, if anyone | Schools, a paid version, or nobody. It changes what to build next |
| Move the site before selling anything | GitHub Pages forbids running an online business on it. Choose the own address first: saved progress belongs to the address, so moving without one leaves it behind |
| Google Play | The site can be wrapped as an app. It needs a developer account in the owner's name |

## Left out for now

| Idea | Reason |
|---|---|
| Accounts, live games, rankings | [Plan 006](006-optional-accounts.md) has the signs to wait for |
| Other languages | Worth doing when it is known where players are |
| Advertisements | They would end the no-tracking promise |
