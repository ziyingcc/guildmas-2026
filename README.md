# 12 Days of Guildmas · Deliverables

This folder contains ready-to-submit code for Factory's **12 Days of Guildmas** event:

## 1. Stop O · Gingerbread Village (`gingerbread-village/`)
Interactive dark-mode holiday village built with zero-dependency HTML/CSS/JS:
- Clickable gingerbread houses (`Icing Bakery`, `Droid Depot`, `Candy Tower`, `Factory HQ`, `Cocoa Stand`) that light up, emit chimney smoke, spawn patrolling Droids, and play Web Audio chimes.
- Animated snowfall canvas (with Blizzard toggle) and passing **Droid Express** train.
- **Candy Rush** mini-game to reach 100% Village Cheer and light the Grand Guildmas Tree.

Preview locally:
```bash
cd gingerbread-village
python3 -m http.server 8080
```
Then open `http://localhost:8080`.

## 2. Stop D · 'Twas the Night (`automation/` & `.github/workflows/`)
A **Naughty-or-Nice TODO & Branch Audit** automation:
- `automation/naughty_or_nice.py`: Scans any repo for `FIXME`/`HACK`/`XXX`/`TODO` markers and git branches, generates `GUILDFEST_REPORT.md`, and optionally posts to a webhook (`--webhook-url`).
- `.github/workflows/guildmas-naughty-or-nice.yml`: Runs on schedule, push, or manual trigger and writes the festive report to GitHub Step Summary.

Run locally:
```bash
python3 automation/naughty_or_nice.py --repo . --out GUILDFEST_REPORT.md
```
