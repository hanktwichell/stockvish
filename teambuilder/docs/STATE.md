# Teams: state

Updated: 2026-12-27 08:07 UTC
Branch: `claude/bold-rubin-02so0h` · Folder: `teambuilder/` · Session: "Teams"

## In short
This project finds, tests and explains the best Reg M-D doubles teams, for tournaments against people and for the Showdown ladder, where our bots play.
The tournament pick is `teams/salamence-kingambit-arcanine-spreads.txt`.
Being worked on now: guides on how to play every team (user request), and a full-strength tournament test of versions of the pick.
Next: save the helpers' guide results, run `node scripts/guides.mjs`, then ask the integrator to merge. Why things are as they are: [DECISIONS.md](DECISIONS.md).

## Versions
| Version | State | Commit | Settings, files (sha256) | Evidence |
|---|---|---|---|---|
| Tournament pick: Mega Salamence / Kingambit / Arcanine-Hisui, `teams/salamence-kingambit-arcanine-spreads.txt` | in play (owner, Dec 25) | file from `db43777fd` | `327971489ac7218c0e8ab450b837505ffb8fe7cbebe7d4866d22c3a0d8c2e164` | docs/FORGE.md, "The tournament pick" and after |
| `teams/floette-goodstuff.txt` | frozen | | `25223ff6a8f998ba3e1d6a86fb35e3aa0d23c875df0416949f006722900b29f2` | docs/TEAMS.md |
| `teams/garchomp-z-floette.txt` | frozen | | `098aaec6ec35744756c75d8d2974d263628c8242a43d0b94ba39c513071c376d` | docs/TEAMS.md |
| New Team S (Basculegion, Regidrago), `guides/teams/01-new-team-s.txt` | ladder round done; further search is the Dragonite session's | | `74d8267fa359a7f399b989a3d52d8fe918c02fc539da101659346b4e8a2ea093` | 159-91, 2118 ± 27 on Dragonite v1.9, best round so far; docs/FORGE.md |
| The Martyrs + Staraptor + Regidrago, `guides/teams/02-...txt` | ladder round running | | `41bf1f4d66b7af57a0e7865b23ed7c6687e306315947952ea4ea474e3e350882` | 76.0% on `ladder-field-2` in simulation; ladder below |

Engine build for the tournament test and the guide games: commit `58bfe059edca3d16431cf332b0f6b298728c924a` (on `origin/main`). Its files in `engine/data/candidates/`:
- `vnet_v16.json` `da48a07690289e1f50f171f5f0860340f35601e4a3bdfe39f5bfadfd4ec6979f`
- `human_policy_v16.json` `572db7915790ae734d577626603f62fcb5e6dff0f5e2a08b7a261b62766254ba`
- `human_policy_v14.json` `39af4e4c13bbf94cc7d3017fe73f4699dff3113380cbe35b3248c5d4a4d38fe7`
- `reply_v17.json` `465da912f76a666de9bbaba1cee61edc29b35f5820dbdd99d93daff4ce306dc4`

## Running now
Partly as of 08:10 UTC Dec 27 (from the session); counts were checked at 08:06.

- **Guide games: every opening of 45 teams against 16 common tournament teams**, for the "how to play it" pages.
  - Command, from `teambuilder/`: `scripts/guide-games.sh DIR ROUNDS guides/teams/NN-....txt`, then the same with `CONFIRM=1` (replays the best openings on fresh games). ROUNDS: 3, then 16 with CONFIRM=1, for new Team S; 1, then 8, for every other team.
  - Then `node scripts/guide-picks.mjs --pack DIR/out TEAM...`: one JSON line a team.
  - Where: four helper sessions, "Guide swarm 0-3" (the owner halved the swarm at 08:10 UTC Dec 27). Swarm 0: 01, then 05, 12, 19, 26, 33, 40. Swarm 1: 02, 06, 09, 13 and so on, swarm 2 the numbers one higher (03, 07, 10, 14), swarm 3 two higher (04, 08, 11, 15). Expected done about 15:00 UTC Dec 27.
  - Output: helpers send their lines to this session by message; save them as `guides/results/*.jsonl`, run `node scripts/guides.mjs`, commit `guides/results` and `site/guides`. **None saved yet.**
  - If cut off: lines not in `guides/results` are lost with this session. Run `guide-games.sh` again for those teams (it resumes only if DIR survives).
- **Tournament test, 500 games a team, Dragonite v1.9 at full strength**, on this machine.
  - First `results/candidates/fresh-field` (5 teams) against `meta/tour-field-4`, seed 9125; then `results/candidates/fresh-field-3` (two Sneasler versions of the pick) against `meta/tour-field-3`, seed 9123, to compare with the pick's 75.7% there.
  - Command, from `teambuilder/`, with engine commit `58bfe059` built (`teameval`), N = 4 then 3, SEED = 9125 then 9123, DIR = `fresh-field` then `fresh-field-3`:
    ```
    export ENGINE_BIN=/path/to/teameval ENGINE_DIR=/path/to/engine VGC_EVAL_WEIGHTS=data/candidates/vnet_v16.json VGC_HUMAN=data/candidates/human_policy_v16.json
    B=search:200:hp=0.9:mr=4/0.5/1:rp=data/candidates/reply_v17.json:ag=1:te=5:st=greedy
    node scripts/engine-rate.mjs --candidates results/candidates/DIR --against tour-field-N --weights meta/tour-field-N/weights.json \
      --games 500 --player $B:p=1000:rc=6:rh=data/candidates/human_policy_v14.json --opp $B:pv=h --seed SEED --threads 4 --out results/engine/DIR
    ```
  - Output: partial lists in `results/engine/fresh-field.parts` (ignored by git, **not pushed**; 11 files at 08:06), results in `results/engine/fresh-field*.md` when done.
  - Rule: suggest changing the tournament pick only if a version clearly wins; the owner approves.
  - If cut off: the same command resumes while the `.parts` folder exists; on a new machine it starts again.
- **The Martyrs (Regidrago version) ladder round**, run by the integrator. 250 games planned, Dragonite v1.9; 24-22 in `ladder/games.json` on `origin/main` at 07:59 UTC.
- **Weather teams on the ladder**, 180 games each planned; rain and dual close to done. All games in `ladder/games.json` since Dec 24: rain 73-91, dual 83-111, Charizard sun 222-144, Torkoal sun 113-113. How these totals map to the 180 is not checked here.

## Next steps
1. Save the helpers' lines, rebuild the guides, commit and push. Hand-written notes are `guides/notes/<slug>.json` (so far new Team S only).
2. Update the claude.ai artifact: `node scripts/site.mjs --artifact FILE`, which embeds the guides; see `site/artifact.json` for the artifact and how to republish.
3. Read the tournament test when it finishes (rule above); note it in docs/FORGE.md.
4. Ask the integrator to merge so the website gets the guides. The App session builds a "How to play this team" view for any team with `src/guide.mjs`.
5. Check whether the simulator reproduces the Martyrs' bad ladder record against one bot's Basculegion / Delphox / Kingambit / Salamence / Sneasler / Sylveon team: list f14 of `meta/ladder-field-2`, previews in `meta/ladder-field-2/previews-martyrs.json`.
6. Then a forge search from the Martyrs with that list weighted up: fit field `ladder-field-2`, guard `tour-field`, holdouts `tour-field-2` and `tour-field-4`. New Team S is left to the Dragonite session.

Waits on the owner: any change to the ladder, the circuit or the tournament pick.

## Open questions and known faults
- The simulator is a weak guide to which team is strong (docs/PEOPLE.md, docs/FORGE.md); real matches between people choose tournament teams.
- Stat points of opposing lists are guesses. Old `meta/ladder-field` has wrong hidden items: use `ladder-field-2`.
- Real matches rate the pick and Mega Floette / Kingambit level; our simulator tests disagree with each other on which is ahead.
- Guide openings: the first pass overrates its winners, so only the replayed games count for the best openings.

## Only on this machine
- **Helper lines not yet in `guides/results`.** Can be made again with `guide-games.sh`; about 30 minutes a team on four cores.
- **`results/engine/*.parts/`**, partial and finished per-list matrices, ignored by git. The unfinished `fresh-field` run restarts from zero without them.
- **Builds** of engine commit `58bfe059` (worktree and cargo target in the scratch folder, under 1 GB). `cargo build --release` makes them again; `guide-games.sh` does this itself.
- **Run scripts in the scratch folder:** the tournament test's is written out above.
- Showdown is not built here.

## How to work on it
- Guide pages: `node scripts/guides.mjs` (from `teambuilder/`). Ladder openings: `git fetch origin main && python3 -I scripts/guide-ladder.py` writes `guides/ladder.json`.
- Page: `node scripts/site.mjs`. Team legality: `npm run validate`.
- Engine tests: `scripts/engine-rate.mjs` and `scripts/forge.mjs` need `ENGINE_BIN` (teameval) and `ENGINE_DIR`; docs/FORGE.md, "How to run". About 1.5 s a game at full strength on 4 cores.
- Search players are limited by time: run one engine job at a time on a machine.
- The Salamence engine session is left alone; it keeps training as is (owner, Dec 26).

## What to read
- [DECISIONS.md](DECISIONS.md): what was decided and why.
- [FORGE.md](FORGE.md): the team improver and, at the end, the latest engine tests.
- [TEAMS.md](TEAMS.md): the teams, their evidence and ladder records.
- [PEOPLE.md](PEOPLE.md): real matches between people and the model of them.
- `site/changelog.json`: dated results in plain words, newest first.
- Earlier handoff of Dec 24: `git show origin/session-notes/reg-md-team-builder:docs/sessions/reg-md-team-builder.md` (much of its "in progress" is over).
- Taking over, all projects: `docs/HANDOFF.md` on `origin/main`.
