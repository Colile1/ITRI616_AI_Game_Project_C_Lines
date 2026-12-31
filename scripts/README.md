# scripts/

Standalone utility scripts for evaluation demos and figure generation.

| File | Purpose |
|------|---------|
| `demo_eval.py` | Run a head-to-head evaluation between two named snapshots and print results |
| `colab_session.py` | Trains on a machine that can disappear: restores, trains, backs up and packs the result |
| `make_report_figures.py` | Regenerate all training figures for all runs |

```powershell
python scripts/demo_eval.py
python scripts/make_report_figures.py
```

## Website scripts

| File | What it does |
|---|---|
| `export_web.py` | Builds the networks, chart data and golden test positions used by `web/` |
| `web_export_format.py` | The 8-bit model format: folds in batch normalisation and rounds the weights |
| `ladder.mjs` | Plays every website opponent against fixed rivals and writes the strength table |
