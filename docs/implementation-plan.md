# Implementation plan

How the desktop project became a live website. The reasons and order are in [improvements.md](improvements.md); the visitors it is designed for are in [user-journeys.md](user-journeys.md).

## Approach

Keep the Python project as the place where training happens, and add a static website in `web/` that runs the trained networks on the visitor's own device.

| Option considered | Decision | Reason |
|---|---|---|
| Python server on a free host | Rejected | Sleeps when idle, limited hours, and pays for every move |
| pygame compiled for the browser | Rejected | PyTorch cannot be included, so the AI would be lost |
| ONNX Runtime Web | Rejected | Adds a download of several megabytes to run one small network |
| Own forward pass in JavaScript | Chosen | 120 lines, no dependencies, one background thread |

## Steps

| Step | What | Finished when | Status |
|---|---|---|---|
| 1 | Bring both branches level with GitHub | Local and remote commits match | Done |
| 2 | Export networks as 8-bit files | Same move as the original network in nearly every test position | Done |
| 3 | Port rules, scoring and input encoding | All positions exported from Python give identical answers | Done |
| 4 | Port the network | Outputs match Python to three decimal places | Done |
| 5 | Add search and rule-based opponents | Longest move well under a second on a laptop | Done |
| 6 | Measure every opponent | Table published with confidence intervals | Done |
| 7 | Build the Play page | A full game works by mouse, touch and keyboard | Done |
| 8 | Build the learning and rules pages | Every figure is loaded from a data file, none typed in | Done |
| 9 | Test and publish automatically | A push to `main` goes live only when all tests pass | Done |
| 10 | Check the live site logged out, on desktop and phone sizes | Every journey completes with no console errors | Done |

## How to change things later

| Task | Command |
|---|---|
| Run the site locally | `npm start`, then open http://localhost:8000 |
| Test the browser code | `npm test` |
| Publish a newly trained network | Edit `web/data/opponents.json`, then `python -m scripts.export_web` |
| Measure opponents again | `node scripts/ladder.mjs --games 200 --out web/data/ladder.json` |

GitHub also reruns the measurement whenever the AI code changes; the table is attached to the "Strength ladder" run.

## Risks

| Risk | How it is handled |
|---|---|
| Browser and Python rules drift apart | `tests/web/golden.test.mjs` compares them on every push |
| A strong claim turns out to be wrong | Strength figures come from a repeatable script with fixed seeds |
| A visitor's connection drops while a network downloads | The page says so, and New game tries again |
| Someone edits a shared link | Links are checked against the rules before they open |
