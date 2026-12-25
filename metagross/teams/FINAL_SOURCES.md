# The held-out teams of the final test (`final.txt`)

125 legal Reg M-D teams (`gen9championsvgc2026regmd`), `F001` to `F125`, built on 2026-12-25 by `../tools/teams/heldout.py`.
sha256 `c0e25c40d50130577e882184e30e9a773808dc6c742f7490b03f6382b603c174`.

**These teams are for the final test only. Nobody plays, trains or tunes on them before it, and nobody looks at results on them.**
Nothing has been played on them: the only checks run were Showdown's team validator and the overlap check below.
From now on, keep every team list of an event dated 2026-12-23 or later out of training and development data too, or the same
teams come back in through another door.

## Sources

Public team lists of eight online tournaments on Limitless (play.limitlesstcg.com), read through its public standings API
(`/api/tournaments/ID/details` and `/standings`), one request a second, no login. The site serves no robots.txt. All eight are dated
2026-12-23 or 2026-12-24 (UTC), after the cutoff of 2026-12-22. Those marked CUSTOM name Regulation M-D in their titles; every kept
team also passes Showdown's validator for the format.

| Date | Limitless id | Format | Players | Full lists | Incomplete | Six already in the repository | Six already taken here | New six | Legal, kept |
|---|---|---|---|---|---|---|---|---|---|
| 2026-12-23 | 6afff40aada8eea1c94ce8cc | M-D | 118 | 118 | 0 | 79 | 3 | 36 | 34 |
| 2026-12-23 | 6b1aa02e13afd1a674547dff | M-D | 92 | 92 | 0 | 64 | 1 | 27 | 27 |
| 2026-12-23 | 6b240ad7d3a8bbad6366be01 | CUSTOM | 97 | 97 | 0 | 57 | 3 | 37 | 35 |
| 2026-12-23 | 6b2a35eeef9304f9b97ab4e4 | CUSTOM | 24 | 24 | 0 | 15 | 2 | 7 | 7 |
| 2026-12-23 | 6b2aaf85ef9304f9b97ab9d2 | M-D | 11 | 11 | 0 | 8 | 1 | 2 | 2 |
| 2026-12-24 | 6b0877a4ada8eea1c94d32e6 | CUSTOM | 9 | 9 | 0 | 6 | 0 | 3 | 3 |
| 2026-12-24 | 6b2bdf38ef9304f9b97ac4e6 | M-D | 18 | 18 | 0 | 11 | 0 | 7 | 6 |
| 2026-12-24 | 6b2c7a925f0cd3586df6298e | CUSTOM | 28 | 28 | 0 | 17 | 0 | 11 | 11 |

397 lists, 130 with a six of Pokémon not seen before, 5 of those rejected by Showdown's validator (typing errors in the lists), 125 kept.
Left out on purpose: two events of Dec 23 whose titles name no regulation, and one M-C event.

## What "held out" means here

One team per six Pokémon, and a six is dropped if the same six (Mega formes and cosmetic formes counted as their species) is in any of:
`salamence/teams/dev.txt` and `final.txt`, `metagross/teams/dev.txt`, `metagross/data/` (if present), every file under `engine/teams/`
(the ladder teams included), the team book `engine/data/teams_md.json`, `tyranitar/data/teams.txt`, `teams/`, the Teams agent's pastes and
the full sets in `teambuilder/meta/events-sets/`, and the sixes met on the ladder (`ladder/games.json`). That was 7,427 known sixes.
A second, separately written check found no six shared with the Salamence, Metagross or `engine/teams` files.

The same species in a different six is allowed, and so is a set that also appears elsewhere: only the six is unique.

## Limits

- Open lists show no stat points. Each set has its own published nature, item, ability and moves, and its species' most common
  spread from the engine's priors (`engine/tools/logs/fill_spreads.py`), as in Salamence's held-out teams. All 750 sets got a real spread.
- The file holds no names, placings or records, and its order is alphabetical by six. The downloaded standings are not in the repository.
- Common sixes are under-represented, since any six seen before Dec 23 is dropped. The set leans towards less usual teams.

## Rebuilding

    SHOWDOWN_DIR=<built pokemon-showdown, the commit in versus/setup.sh> python3 metagross/tools/teams/heldout.py metagross/teams/final.txt <cache dir outside the repo> \
      6b2c7a925f0cd3586df6298e 6b2bdf38ef9304f9b97ac4e6 6b0877a4ada8eea1c94d32e6 6b2aaf85ef9304f9b97ab9d2 6b1aa02e13afd1a674547dff 6afff40aada8eea1c94ce8cc 6b240ad7d3a8bbad6366be01 6b2a35eeef9304f9b97ab4e4

Needs `npm ci` in `engine/harness`. A rebuild after the repository gains team files can drop teams, so the committed file and its hash are the reference.
