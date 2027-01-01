# The panel

The done bar says Metagross must not be just an engine-killer: *it also does at least as well as our best engine
against a varied panel: the human-like player, older versions and the heuristic player*. This folder is that panel
and the scripts that score any engine against it. Measuring only: nothing is trained on the panel's games.

## Members

| Group | In the simulator (`panel.txt`) | In real Showdown (`panel-showdown.txt`) |
|---|---|---|
| Heuristic | the shared simulator's `sh`, `greedy`, `mbp` | the harness's `heuristic` player (damage calculator, Protect, speed control) |
| Human-like | ours (`hl:nets/human.bin`), and the shared model of ladder players (`human`), each drawing and at its likeliest | ours (`hl_engine`) |
| Older versions | Dragonite's search with the v1.4 and v1.3 networks, Metagross's first rules of thumb | Dragonite v1.5, Tyranitar v1.2, Salamence v1.0 from their release commits |

**The human-like player** (`src/lib.rs`, `Hl`) is a network of Metagross's shape that was only shown what people chose
in public Reg M-D best-of-three replays (open sheets, bots' battles left out) and who won. It doesn't search: it draws
its choice from what the network thinks a person would do. `human.sh` makes it: the shared fetch tool with its built-in
delay, the shared ingest tool, `bin/humanrec`, then `train_human.py` (Metagross's own model and losses). The replays stay in a cache folder outside
the repository; only the weights are committed. `nets/human.txt` says what the committed network was made from.

## Scoring an engine

In the simulator (both sides' sets open; fast, for development), from `metagross/`:

    panel2/target/release/panel mg:data/nN.bin:steps=16 panel2/panel.txt 100 4 1 teams/dev.txt runs/panel-nN
    panel2/target/release/panel sal:../salamence/nets/salamence.bin:ms=100 panel2/panel.txt 100 4 1 teams/dev.txt runs/panel-sal

The same seed and teams give both engines the same pairs. A stopped run carries on, and a later run with more pairs
adds to it. Output: `summary.md` and `summary.json` in the output folder. `python3 panel2/compare.py OUT_A OUT_B` gives
the difference between two engines member by member over the same pairs, and says who is ahead.

In real Showdown at release settings (what the bar is about):

    bash versus/setup.sh W d18=... t18=... s11=... v15=059d7bc3 t12=c44e8f9f s10=c25e1e5      # once
    bash metagross/panel2/showdown.sh W mg  200 runs/sd-panel-mg        # SHEETS=ots for open sheets
    bash metagross/panel2/showdown.sh W s11 200 runs/sd-panel-s11
    python3 metagross/panel2/summary.py runs/sd-panel-mg runs/sd-panel-s11

The engine's settings are read from `match/mg.sh`'s own table, so a panel match and a head-to-head match play the same
Metagross. The last line prints the difference between the two engines member by member over the same pairs, and
says whether the first is ahead, level or behind on the whole panel. Members whose build is missing are left out with
a warning.

## Files

- `src/lib.rs`: the human-like player; `make` (every player spec: `hl:`, `sal:`, `mg:`, `br:`, the shared simulator's).
- `src/bin/panel.rs`: the scorer in the simulator. `src/bin/humanrec.rs`: replays' turns into training records.
- `src/bin/hl_engine.rs`: the human-like player behind the command protocol, for Showdown.
- `showdown.sh`, `showdown.js`, `summary.py`: the panel in Showdown. `showdown.js` is `match/match.js` (Salamence's
  match script) cut down, with the harness's own players allowed as members.
- `human.sh`, `train_human.py`, `bin2pt.py`: making the human-like network. `compare.py`: two engines on the simulator panel.

## Rules

No player names or raw replays in the repository. `teams/final.txt` is for the one final test (`showdown.sh` asks for
`FINAL_TEST=1` before it will use it). The current Salamence, Dragonite and Tyranitar are not members: they are the exam.

## Results

See `RESULTS.md`.
