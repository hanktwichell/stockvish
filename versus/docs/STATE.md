# Versus: state

Updated: 2026-12-31 13:36 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. **Salamence v1.7 is final (13:26 UTC Dec 31)** and is current in place of v1.6; its six matches
against the newest three, open and closed, were created at 13:34 (due about 22:00 to 23:00). **Twelve matches are running or starting**:
those six, four of Dragonite v1.16 and the last two of the Tyranitar v1.14 round (`tyranitar35`, `37`). Next: finish each as it reports,
then the Elo refit for the v1.14 round once those two are in.

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.16 | final, the newest for both formats (decision 48): it passed its own open-sheet match, 621-579 against v1.14.1, in its session; replaces v1.15 in the closed-sheet links, and v1.14.1's matches are no longer in the current links. On the normal ladder since 07:26 UTC and in best of three since 09:48 UTC Dec 31 (`ladder/versions.json` on `main`) | `176bfa5873ad36b7cb98d5c6538432e20885bb7f` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `w8=battle`; preview and all battle moves by the mover: Salamence's `a8775b4bbb6901786c6681964bb8af6df2a9ae80` with `engine/patches/salamence_v16_preview_time.patch`; match settings in `results/tyranitar38/run.sh` (closed), `results/tyranitar39/run.sh` (open) | its session's tests (engine state file on its branch); our matches running |
| Salamence v1.7 | **final** (13:26 UTC Dec 31), current in place of v1.6, both formats here. Salamence's own state file (13:28) has the ladder's best of three still on v1.6 until v1.7 passes a test running there | `a8775b4bbb6901786c6681964bb8af6df2a9ae80`, harness of the same commit | v1.6's `SAL_SET` plus `w8=battle`, `SAL_NET` unset, `pn=35`, `SAL_NOTILES=1`; needs AVX-512 VNNI | its own test: level with v1.6 (+0.3 ± 2.6 points); our six matches |
| Dragonite v1.15 | final, followed by v1.16 with closed sheets; made for closed sheets only; matches `salamence31`, `tyranitar29`, `metagross10`, `tyranitar33` final | `30ceec1c2c858c2c729b51198ab9971f480eed33` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `mo` instead of `mb`: preview by the mover, battle moves its own. Mover: Salamence v1.6 `8b0896f8` with `salamence_v16_look.patch` and `salamence_v16_preview_time.patch`, both from `30ceec1c` | its session's tests; our matches; Elo 1864 ± 22 |
| Dragonite v1.14.1 | final; matches final | `669ed34fa3804d9d5fa88f9a904460c2aae04f43`, mover: Salamence v1.6 with `engine/patches/salamence_v16_look.patch` | without AMX; `results/tyranitar27/`, `28/`, `32/`, `salamence29/`, `30/`, `metagross9/` | `ladder/versions.json` on `main`; each `RESULTS.md` |
| Salamence v1.6 | replaced by v1.7; matches final but `tyranitar35` (running) | `8b0896f8ad117529aa256e08ba48906280168b40` | Without AMX: v1.5's `SAL_SET` plus `pvgrid=1`. With AMX leave `pvgrid` out (plays as v1.5 plus two rare repairs) | `salamence/docs/HANDOFF.md` on its branch |
| Tyranitar v1.14 | final per its session; on a ladder since 04:07 UTC Dec 31 (`ladder/versions.json`); matches: `tyranitar34`, `36`, `metagross18`, `19` final, `35`, `37` running | `fa6ba893b16a32d5bfe69de4699812d5dc7b65bd` (on `claude/bold-fermat-k1jrsz`) | v1.13 with its predictors of ladder players' moves and team previews refitted; match settings as v1.13's | its own test 48.9% ± 3.5 against v1.13, missing one of its conditions; the owner allowed it anyway |
| Tyranitar v1.13 | final since 01:42 UTC Dec 30; on both ladders since 02:19 UTC; `tyranitar30` to `33`, `metagross13`, `14` final | `b259b8a74de990c1cee66cba4e1f930a700ec943` (on `claude/bold-fermat-k1jrsz`) | v1.12 with its own network choosing the moves to search; match settings as v1.12's (`TYR_TURN` unset: ladder only) | Tyranitar's state file |
| Metagross v0.4 | on the normal ladder since 16:55 UTC Dec 30 (best of three stays on v0.2); `metagross15` to `17` final | `ef59aac25bc7c9cde8746a5eeb0a266ff4448a85` (on `claude/nice-allen-92zq92`) | v0.3 with `MG_SET` `pk=0.5` (preview expects, for half, what ladder opponents bring, from `metagross/nets/picks.json`) and an Imprison repair; same network n122 (sha256 below) | README; decisions 42, 43; Elo 1852 ± 23 |
| Metagross v0.3 | replaced by v0.4 on the normal ladder; `metagross9` to `14` final | `54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c` (on `claude/nice-allen-92zq92`) | network n122, sha256 `7995213d4e32e4b607d92602a352c7cd5904ca6639b4591aafac049f2ef03efc`; match settings in each `run.sh` and decisions 37, 38, 40 | Metagross's state file; its project has not tested v0.3 with open sheets |
| Tyranitar v1.12 | replaced by v1.13; matches final | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | `TYR_TRUST` v1.11's, in each `run.sh` | README |
| Dragonite v1.14, v1.13; Salamence v1.5, v1.4; older | replaced; matches final | v1.14 `57d75356`, v1.13 `c3614310`, Salamence v1.5 `79534031`; full ones in each `run.sh` | `results/<name>/run.sh`; these need AMX | README |

All matches use the file of real teams without our 15 teams (checksum in
`setup.sh`). Sha256 of the engines' own network files are not recorded here, except Metagross's.

## Running now

Pushed counts are from the match branches' last commit messages at 13:36 UTC Dec 31. All without AMX.

| Match | Seats | Sheets | Games pushed | Due | Session | Compare with |
|---|---|---|---|---|---|---|
| `tyranitar35` | Salamence v1.6 v. Tyranitar v1.14 | closed | 2,235 of 2,250 | any time | `session_012Cc21XAR4NWp3s68iQSgKQ` | `tyranitar31` |
| `tyranitar37` | Dragonite v1.15 v. Tyranitar v1.14 | closed | 2,213 of 2,250 | any time | `session_012Cc21XD255dPKP2NoeBmjP` | `tyranitar33` |
| `tyranitar38` | Dragonite v1.16 v. Tyranitar v1.14 | closed | 1,631 of 2,250 | about 16:00 | `session_012Cc21WtCFTuUiLgirfaTab` | `tyranitar37` |
| `metagross20` | Dragonite v1.16 v. Metagross v0.4 | closed | 1,733 of 2,250 | about 16:00 | `session_012Cc21VdSCqjJG29tweeseg` | `metagross15` |
| `tyranitar39` | Dragonite v1.16 v. Tyranitar v1.14 | open | 181 of 2,025 | about 21:00 to 22:00 | `session_012Cc21YPnWPgP2i6szL28EN` | `tyranitar36` |
| `metagross21` | Dragonite v1.16 v. Metagross v0.3 | open | 179 of 2,025 | about 21:00 to 22:00 | `session_012Cc21XUZDbcGGxeJ9HzJ5F` | `metagross9` |
| `salamence32` | Dragonite v1.16 v. Salamence v1.7 | closed | no branch at 13:36 | about 22:00 to 23:00 | `session_012Cc21XFD3UaCwp49ct8Rgn` | `salamence30` |
| `salamence33` | Dragonite v1.16 v. Salamence v1.7 | open | no branch at 13:36 | about 22:00 to 23:00 | `session_012Cc21WrqtKBYn2bFg27D43` | `salamence29` |
| `tyranitar40` | Salamence v1.7 v. Tyranitar v1.14 | open | no branch at 13:36 | about 22:00 to 23:00 | `session_012Cc21ZaAsRTPBEWLpyQ7TX` | `tyranitar34` |
| `tyranitar41` | Salamence v1.7 v. Tyranitar v1.14 | closed | no branch at 13:36 | about 22:00 to 23:00 | `session_012Cc21VF6JAYDpwXbAcK69W` | `tyranitar35` |
| `metagross22` | Salamence v1.7 v. Metagross v0.3 | open | no branch at 13:36 | about 22:00 to 23:00 | `session_012Cc21Vpg8UD8HJhz9WKDBv` | `metagross11` |
| `metagross23` | Salamence v1.7 v. Metagross v0.4 | closed | no branch at 13:36 | about 22:00 to 23:00 | `session_012Cc21XzAwVTqzeUhjCZPfn` | `metagross16` |

- Each on branch `claude/versus-<name>`; the command and setup line are in the header of `results/<name>/run.sh`, steps in `RUNNING.md`. A
  match cut off goes on as `RUNNING.md` says.
- **Rule, set beforehand:** all games are played, no early reading. Each is compared pairing by pairing with the match in the last column
  (closed: `tools/fin2.py`; open: `tools/fin3.py`). Tyranitar v1.14's round: about no change from v1.13 was expected.
- Dry tests clean for all of them. `tyranitar38`, `metagross20` started 07:11 UTC, `tyranitar39`, `metagross21` 12:53. The six v1.7 matches:
  set up with `tools/gen24.py` at `e8880fbe3`; open ones 2,025 games, closed 2,250, 8 to 9 hours. If a branch never appears, the match did not
  start: start it from its `run.sh`.
- **Expected in `games.jsonl` for the v1.16 matches:** `moved.dragonite` equals `decisions[0]`; `preview.dragonite` is `35 both`.
- **`35 battle` in a preview:** the mover times its bigger preview network first (`preview::quick`) and leaves it out for that preview when
  the machine is busy. Seen in 2 of 11 dry games (two matches sharing this machine), 0 of 2,546 games of the v1.16 matches at 12:39, and 17
  games of `tyranitar34` (Salamence v1.6, slower processor). Harmless when rare.
- **If v1.14 fails the integrator's checks:** stop the matches and tell the owner.

## Next steps

1. **As each of the twelve reports:** "Finishing a match" below.
2. **After `tyranitar35` and `37` (rest of the v1.14 round):** Elo lines and refit (closed sheets only, in `MATCHES` in `elo.py`:
   `('s16','t114', ...tyranitar35..., 'salamence')`, `('d115','t114', ...tyranitar37...)`, `('m04','t114', ...metagross19..., 'metagross')`), Elo
   page notes, README "Running since" to "Played", results to the engine sessions.
3. **After the closed matches of v1.16 and v1.7:** the same, with `('d116','t114', ...tyranitar38...)`, `('d116','m04', ...metagross20...)`,
   `('d116','s17', ...salamence32...)`, `('s17','t114', ...tyranitar41..., 'salamence')`, `('s17','m04', ...metagross23..., 'salamence')` (`s17`
   and `d116` are already in `NAMES`). Open-sheet matches are not in the Elo.
4. **Merge:** the integrator was asked (about 13:45 UTC) to merge the head, then `22a28e82d4`; `main` had not yet taken `e8880fbe3` when this was written.
5. **When another version of an engine is final,** match it against the newest of the others, without asking (decision 4).

## Latest results and Elo

- **`metagross19`** (closed, in the Elo refit still to come): Metagross v0.4 **908-1,342** Tyranitar v1.14 (40.4% ± 2.2 for Metagross);
  Tyranitar 2.8 ± 2.8 points better than v1.13 did (`metagross17`).

Open sheets, without AMX, checks clean; **not in the Elo**:

- **`tyranitar34`:** Salamence v1.6 **1,048-977** Tyranitar v1.14 (51.8% ± 1.9), sets 353-322; 0.5 ± 2.9 points from v1.13's match
  (`tyranitar30`). Its machine was slower: 56 of 2,025 previews were not `35 both` (39 with 32-34 searches, 17 `35 battle`), too few to matter.
- **`tyranitar36`:** Dragonite v1.14.1 **1,023-1,002** Tyranitar v1.14 (50.5% ± 2.0), sets 336-339; 0.2 ± 2.8 points from `tyranitar32`.
- **`metagross18`:** Metagross v0.3 **930-1,095** Tyranitar v1.14 (45.9% ± 2.2 for Metagross), sets 300-375; Tyranitar 1.4 ± 2.7 points worse
  than v1.13 did (`metagross13`). No trouble.

**Metagross v0.4**, closed (`metagross15` to `17`): no gain over v0.3 between engines (+0.3 points on average); its preview was learned from
ladder players, so these matches can't show its worth there. Scores: `results/<name>/RESULTS.md` and `README.md`.

**Elo** (`42ad0ea7f`): Salamence v1.6 1945 ± 22, Dragonite v1.14.1 1925 ± 23, Tyranitar v1.13 1917 ± 23, Dragonite v1.15 1864 ± 22,
Metagross v0.4 1852 ± 23, v0.3 1852 ± 22. Current values: `elo/elo.json` (also refreshed on `main`).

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

- **`35 battle` previews** (see "Running now"): check how often they occur in each v1.16 and v1.7 match before reading it.
- **`style=` in v1.16's closed-sheet matches:** their `run.sh` has `style=greedy` (taken from `salamence30`, v1.14.1's). `tools/gen22.py` changes only the
  mover and `w8=battle` on Dragonite's side. Dragonite's state file gives `cautious` for v1.16 on the ladder, and v1.15's matches were changed
  to `cautious` (decision 33). Harmless: `style=` only counts when Dragonite chooses a move itself (Dragonite's STATE.md at 176bfa587, below v1.16's spec), and here the mover chooses every one; a row with `moved.dragonite` below `decisions[0]` would be the exception.
- **Salamence v1.5 fault:** a Zoroark on its own team can lead to an illegal move. Look at the fallbacks for teams with one.
- **Dragonite's movers:** v1.13's moves are Salamence v1.4's, v1.14's v1.5's (patched), v1.14.1's v1.6's (patched), v1.16's Salamence
  v1.7's (`a8775b4bb`, patched).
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
