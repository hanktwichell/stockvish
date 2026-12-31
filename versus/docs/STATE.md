# Versus: state

Updated: 2026-12-31 12:39 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. **Nine matches are running or starting**: five of Tyranitar v1.14 (due by about 13:15 UTC Dec 31),
two closed-sheet ones of Dragonite v1.16 (`tyranitar38`, `metagross20`; about 16:00) and two open-sheet ones of v1.16 (`tyranitar39`,
`metagross21`; set up in `fbe53e1c5`, starting about 12:45). `tyranitar36` is finished. Next: finish each as it reports, then v1.16 against
Salamence, open and closed, once Salamence's v1.7 result is in (about 13:10 to 13:30 UTC).

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.16 | final, the newest for both formats (decision 48): it passed its own open-sheet match, 621-579 against v1.14.1, in its session; replaces v1.15 in the closed-sheet links, and v1.14.1's matches are no longer in the current links. On the normal ladder since 07:26 UTC and in best of three since 09:48 UTC Dec 31 (`ladder/versions.json` on `main`) | `176bfa5873ad36b7cb98d5c6538432e20885bb7f` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `w8=battle`; preview and all battle moves by the mover: Salamence's `a8775b4bbb6901786c6681964bb8af6df2a9ae80` with `engine/patches/salamence_v16_preview_time.patch`; match settings in `results/tyranitar38/run.sh` (closed), `results/tyranitar39/run.sh` (open) | its session's tests (engine state file on its branch); our matches running |
| Salamence v1.7 candidate | **not v1.7 yet**: result due about 13:10 to 13:30 UTC Dec 31 | `a8775b4bbb6901786c6681964bb8af6df2a9ae80` | v1.6's `SAL_SET` plus `:w8=battle`, `pn=35`, `SAL_NOTILES=1`, `SAL_NET` unset; needs AVX-512 VNNI | Salamence's own test, running |
| Dragonite v1.15 | final, followed by v1.16 with closed sheets; made for closed sheets only; matches `salamence31`, `tyranitar29`, `metagross10`, `tyranitar33` final | `30ceec1c2c858c2c729b51198ab9971f480eed33` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `mo` instead of `mb`: preview by the mover, battle moves its own. Mover: Salamence v1.6 `8b0896f8` with `salamence_v16_look.patch` and `salamence_v16_preview_time.patch`, both from `30ceec1c` | its session's tests; our matches; Elo 1864 ± 22 |
| Dragonite v1.14.1 | final; matches final | `669ed34fa3804d9d5fa88f9a904460c2aae04f43`, mover: Salamence v1.6 with `engine/patches/salamence_v16_look.patch` | without AMX; `results/tyranitar27/`, `28/`, `32/`, `salamence29/`, `30/`, `metagross9/` | `ladder/versions.json` on `main`; each `RESULTS.md` |
| Salamence v1.6 | final; matches with open sheets final (v. v1.14.1, Tyranitar v1.13, Metagross v0.3), closed v. Metagross v0.3 and Tyranitar v1.13 final | `8b0896f8ad117529aa256e08ba48906280168b40` | Without AMX: v1.5's `SAL_SET` plus `pvgrid=1`. With AMX leave `pvgrid` out (plays as v1.5 plus two rare repairs) | `salamence/docs/HANDOFF.md` on its branch |
| Tyranitar v1.14 | final per its session; on a ladder since 04:07 UTC Dec 31 (`ladder/versions.json`); matches: `tyranitar36` final, five running | `fa6ba893b16a32d5bfe69de4699812d5dc7b65bd` (on `claude/bold-fermat-k1jrsz`) | v1.13 with its predictors of ladder players' moves and team previews refitted; match settings as v1.13's | its own test 48.9% ± 3.5 against v1.13, missing one of its conditions; the owner allowed it anyway |
| Tyranitar v1.13 | final since 01:42 UTC Dec 30; on both ladders since 02:19 UTC; `tyranitar30` to `33`, `metagross13`, `14` final | `b259b8a74de990c1cee66cba4e1f930a700ec943` (on `claude/bold-fermat-k1jrsz`) | v1.12 with its own network choosing the moves to search; match settings as v1.12's (`TYR_TURN` unset: ladder only) | Tyranitar's state file |
| Metagross v0.4 | on the normal ladder since 16:55 UTC Dec 30 (best of three stays on v0.2); `metagross15` to `17` final | `ef59aac25bc7c9cde8746a5eeb0a266ff4448a85` (on `claude/nice-allen-92zq92`) | v0.3 with `MG_SET` `pk=0.5` (preview expects, for half, what ladder opponents bring, from `metagross/nets/picks.json`) and an Imprison repair; same network n122 (sha256 below) | README; decisions 42, 43; Elo 1852 ± 23 |
| Metagross v0.3 | replaced by v0.4 on the normal ladder; `metagross9` to `14` final | `54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c` (on `claude/nice-allen-92zq92`) | network n122, sha256 `7995213d4e32e4b607d92602a352c7cd5904ca6639b4591aafac049f2ef03efc`; match settings in each `run.sh` and decisions 37, 38, 40 | Metagross's state file; its project has not tested v0.3 with open sheets |
| Tyranitar v1.12 | replaced by v1.13; matches final | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | `TYR_TRUST` v1.11's, in each `run.sh` | README |
| Dragonite v1.14, v1.13; Salamence v1.5, v1.4; older | replaced; matches final | v1.14 `57d75356`, v1.13 `c3614310`, Salamence v1.5 `79534031`; full ones in each `run.sh` | `results/<name>/run.sh`; these need AMX | README |

All matches use the file of real teams without our 15 teams (checksum in
`setup.sh`). Sha256 of the engines' own network files are not recorded here, except Metagross's.

## Running now

Pushed counts are from the match branches' last commit messages at 12:39 UTC Dec 31. All without AMX.

| Match | Seats | Sheets | Games pushed | Due | Session | Compare with |
|---|---|---|---|---|---|---|
| `tyranitar34` | Salamence v1.6 v. Tyranitar v1.14 | open | all 2,025 (not yet checked or finished here) | by about 13:15 | `session_012Cc21WNMdR2BKbzHPgTsG8` | `tyranitar30` |
| `metagross18` | Metagross v0.3 v. Tyranitar v1.14 | open | 2,019 of 2,025 | by about 13:15 | `session_012Cc21W7uDh5LywqKg9HJAi` | `metagross13` |
| `tyranitar35` | Salamence v1.6 v. Tyranitar v1.14 | closed | 2,124 of 2,250 | by about 13:15 | `session_012Cc21XAR4NWp3s68iQSgKQ` | `tyranitar31` |
| `tyranitar37` | Dragonite v1.15 v. Tyranitar v1.14 | closed | 2,087 of 2,250 | by about 13:15 | `session_012Cc21XD255dPKP2NoeBmjP` | `tyranitar33` |
| `metagross19` | Metagross v0.4 v. Tyranitar v1.14 | closed | 2,137 of 2,250 | by about 13:15 | `session_012Cc21XPrgp4i6biS6Htyyh` | `metagross17` |
| `tyranitar38` | Dragonite v1.16 v. Tyranitar v1.14 | closed | 1,396 of 2,250 | about 16:00 | `session_012Cc21WtCFTuUiLgirfaTab` | `tyranitar37` |
| `metagross20` | Dragonite v1.16 v. Metagross v0.4 | closed | 1,457 of 2,250 | about 16:00 | `session_012Cc21VdSCqjJG29tweeseg` | `metagross15` |
| `tyranitar39` | Dragonite v1.16 v. Tyranitar v1.14 | open | 0 of 2,025; no branch at 12:39 | about 21:00 to 22:00 | by title "Versus match: tyranitar39…" | `tyranitar36` |
| `metagross21` | Dragonite v1.16 v. Metagross v0.3 | open | 0 of 2,025; no branch at 12:39 | about 21:00 to 22:00 | by title "Versus match: metagross21…" | `metagross9` |

- Each on branch `claude/versus-<name>`; the command and setup line are in the header of `results/<name>/run.sh`, steps in `RUNNING.md`. A
  match cut off goes on as `RUNNING.md` says.
- **Rule, set beforehand:** all games are played, no early reading. Tyranitar v1.14's: pairing by pairing against v1.13's same match
  (`tools/fin3.py` open, `tools/fin2.py` closed); about no change is expected. v1.16's closed: against v1.15's match by `tools/fin2.py`;
  v1.16's open: pairing by pairing against v1.14.1's match in the last column (`tools/fin3.py`).
- `tyranitar38` and `metagross20` started 07:11 UTC, tests clean. `tyranitar39` and `metagross21`: sets of three, 2,025 games, 8 to 9 hours,
  set up with `tools/gen23.py` at `fbe53e1c5`, dry tests clean. If a branch never appeared, the match did not start: start it from its `run.sh`.
- **Expected in `games.jsonl` for all four v1.16 matches:** `moved.dragonite` equals `decisions[0]`; `preview.dragonite` is `35 both`.
- **`35 battle` in a preview:** the mover times its bigger preview network first (`preview::quick`) and leaves it out for that preview when
  the machine is busy. Seen in 2 of 11 dry games, when two matches shared this machine; 0 of 2,546 games in the running v1.16 matches.
  Harmless when rare.
  `preview.dragonite` is `35 both`.
- **If v1.14 fails the integrator's checks:** stop the matches and tell the owner.

## Next steps

1. **As each of the nine reports:** "Finishing a match" below.
2. **After the five other v1.14 matches:** Elo lines and refit (closed sheets only, in `MATCHES` in `elo.py`: `('s16','t114', ...tyranitar35...,
   'salamence')`, `('d115','t114', ...tyranitar37...)`, `('m04','t114', ...metagross19..., 'metagross')`), Elo page notes, README "Running since"
   to "Played", merge request (`fbe53e1c5`, which includes `tyranitar36`, is already
   requested from the integrator; not in `main` at this note), results to the engine sessions.
3. **After `tyranitar38` and `metagross20`:** the same, with `('d116','t114', ...tyranitar38...)` and `('d116','m04', ...metagross20...)`
   (`d116` is already in `NAMES` and the style line).
   `tyranitar39` and `metagross21` are open sheets: not in the Elo.
4. **Salamence's v1.7 result** (due about 13:10 to 13:30 UTC): then set up Dragonite v1.16 against Salamence, closed
   (`salamence32`) and open (`salamence33`). If the candidate
   `a8775b4bb` passes it is v1.7 and is played with the settings in "Versions" (machine with AVX-512 VNNI); it then also needs matches against
   Tyranitar v1.14 and Metagross. If it fails, play v1.6 (`8b0896f8a`). Don't call it v1.7 before the result.
5. **When another version of an engine is final,** match it against the newest of the others, without asking (decision 4).

## Latest results and Elo

**`tyranitar36`**, open sheets, without AMX, checks clean (no trouble, HP matches): Dragonite v1.14.1 **1,023-1,002** Tyranitar v1.14
(50.5% ± 2.0), sets 336-339; 0.2 ± 2.8 points from v1.13's same match (`tyranitar32`). Open sheets, so not in the Elo.

**Metagross v0.4**, closed sheets, without AMX, 2,250 games each, checks clean. Scores are the first name's share (95% range); the change is
v0.4 against v0.3 on the same pairings (`metagross10`, `12`, `14`).

| Match | Result | v0.4 against v0.3 |
|---|---|---|
| `metagross15` | Dragonite v1.15 **1,184-1,066** Metagross v0.4 (52.6% ± 2.2) | -1.2 ± 2.9 |
| `metagross16` | Salamence v1.6 **1,464-786** Metagross v0.4 (65.1% ± 1.9) | -1.8 ± 2.5 |
| `metagross17` | Metagross v0.4 **972-1,278** Tyranitar v1.13 (43.2% ± 2.0) | +3.9 ± 2.7 |

On average +0.3: **no gain between engines.** The new preview was learned from ladder players, so these matches can't show its worth on the
ladder. The integrator recounted all three and posted the v0.3 comparison to Metagross's project. Full notes: `results/<name>/RESULTS.md`.
Earlier rounds' scores are in `README.md`.

**Elo** as refitted with these three (`42ad0ea7f`): Salamence v1.6 1945 ± 22, Dragonite v1.14.1 1925 ± 23, Tyranitar v1.13 1917 ± 23,
Dragonite v1.15 1864 ± 22, Metagross v0.4 1852 ± 23, v0.3 1852 ± 22. `elo.py`, the Elo page's notes and the README are done. Current values:
`elo/elo.json` (also refreshed on `main`).

## Starting a match

- Steps for the match session: `versus/RUNNING.md`. Each match is its own cloud session on branch `claude/versus-<name>`; numbering rule in
  the README. Copy the nearest `results/<name>/run.sh`; its header has the setup line.
- Setup about 10 minutes (`versus/setup.sh /tmp/w NAME=COMMIT...`; several patches as `+C:FILE+C:FILE`), a 3-minute dry run, then 8 to 9 hours of play, two games at a time on at
  least 4 processors. 2,025 games with open sheets, 2,250 closed.
- Without AMX (v1.14.1's round): setup with `d1141=<commit above>`,
  `s16d=8b0896f8ad117529aa256e08ba48906280168b40+669ed34fa3804d9d5fa88f9a904460c2aae04f43:engine/patches/salamence_v16_look.patch`, then
  `t112=fb5280ef...` or `s16=8b0896f8...`. Settings: `SAL_NOTILES=1` for all Salamence programs, `pn=35` previews on both sides, `pvgrid=1`,
  `SAL_NET` unset.
- Check `preview` in `games.jsonl`: `35 both` expected; less means an overloaded machine, `judge battle` means the wide network wasn't used.
  Check `moved` (equals all decisions) and `moverFailed` in `trouble`.
- After a restart a machine can have another processor, and the Salamence and Metagross programs built for the old one crash with `SIGILL`:
  rebuild (`cargo clean --release`, `setup.sh`) and repeat the short test (`RUNNING.md`). This happened on this session's machine at 03:46 UTC
  Dec 31, in test games only; no match games were affected.
- Versions that need AMX (Salamence v1.4 and v1.5, Dragonite v1.13 and v1.14, Metagross): check `lscpu | grep amx_tile`; a new cloud session
  can land on a machine without it, then start another with the same settings and branch.
- Live page, from `versus/`: `PLANNED=<games> ./live.sh results/<name> <name> "<title>"`. Background commands stop after 2 hours: restart both.
- When an expected match report is late, check the match branches and sessions: a session stopped by a usage limit may not resume by itself.
  If cut off, check the branch for pushed games and follow `RUNNING.md`; don't read half a match as a result.

## Finishing a match

1. `tools/take.sh <name>` (`PLANNED=2025` for open sheets). It resolves a merge conflict in `elo/elo.json` with `main`'s copy.
2. `tools/fin3.py` (open) or `tools/fin2.py` (closed); `python3 report.py results/<name>/games.jsonl`; write the "How to read it" notes
   (examples in `tools/`); `tools/done.sh`; tell the owner the final score.
3. Closed sheets only, when the round is in: add to `MATCHES` in `elo.py`, e.g. `('d1141','s16',*score('results/salamence30/games.jsonl'))`,
   then from `versus/` run `OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 elo.py ../ladder/games.json elo/elo.json` (needs numpy);
   update the notes in `elo/index.html` and the README.
4. Merge request to the integrator (only it merges to `main`), results to the engine sessions.

## Open questions and known faults

- **`35 battle` previews** (see "Running now"): check how often they occur in each v1.16 match before reading it.
  matches here. Whether to match v1.16 with open sheets is not decided in this file or `DECISIONS.md`.
- **`style=` in v1.16's closed-sheet matches:** their `run.sh` has `style=greedy` (taken from `salamence30`, v1.14.1's). `tools/gen22.py` changes only the
  mover and `w8=battle` on Dragonite's side. Dragonite's state file gives `cautious` for v1.16 on the ladder, and v1.15's matches were changed
  to `cautious` (decision 33). Harmless: `style=` only counts when Dragonite chooses a move itself (Dragonite's STATE.md at 176bfa587, below v1.16's spec), and here the mover chooses every one; a row with `moved.dragonite` below `decisions[0]` would be the exception.
- **Salamence v1.5 fault:** a Zoroark on its own team can lead to an illegal move. Look at the fallbacks for teams with one.
- **Dragonite's movers:** v1.13's moves are Salamence v1.4's, v1.14's v1.5's (patched), v1.14.1's v1.6's (patched), v1.16's the
  Salamence v1.7 candidate's (patched).
- **Tyranitar v1.12's match settings** are exactly v1.11's (`TYR_TRUST=0.3/0.05/0.5/0.95` open, `0.65/0.05/0.2/0.95` closed, `TYR_TURN` and
  `TYR_LADDER` unset), not the ladder's. Its session hasn't tested the closed values against engines with v1.12; they could cost a little at
  preview.
- Tyranitar v1.11 and v1.12 play through their own commits' harnesses and v1.10 through v1.9's, so differences may partly come from it.
- `elo/elo.json` is also rewritten on `main` by the site refresher (`docs/WORKING_TOGETHER.md`): expect to merge it.
- The live pages read from the match branches: keep each `claude/versus-<name>` branch until its final page is on `main`. The older match
  sessions are idle and their branches are left for the owner to delete.

## Only on this machine

- The scratch folder's working copies of the finishing scripts; copies are in `versus/tools/`. They hold the scratch path (`S=...`): change it.
  `done.sh` also expects in that folder the report as `r.md` and the README bullet as `bullet.md`, written by hand or with `report.py` for
  each match. `chk6.js` needs Playwright.
- Builds in `/tmp/w`, where present: made again with `setup.sh` (about 10 minutes).

Match games and hourly memory copies are on the match branches.

## What to read

- `versus/docs/DECISIONS.md`: what was decided and by whom.
- `versus/README.md`: every match, newest first, with scores and the numbering rule.
- `versus/RUNNING.md`: steps for a match session.
- `versus/tools/README.md`: the finishing scripts.
- `versus/results/<name>/RESULTS.md` and `run.sh`: each match's result and exact settings.
- Older note (December 24, superseded on state): branch `session-notes/versus-engine-matches`, `docs/sessions/versus-engine-matches.md`.
