# Versus: state

Updated: 2026-12-31 04:02 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. **Running: Tyranitar v1.14 against the newest three, open and closed sheets** (six matches, started
04:02 UTC Dec 31, expected about 12:00 to 14:00 UTC). The last finished round is Metagross v0.4's, in `main` (merge `27163d36a`). Next: finish
the six matches as they report (see "Running now").

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.15 | final; made for closed sheets only (with open ones v1.14.1 stays newest); matches `salamence31`, `tyranitar29`, `metagross10`, `tyranitar33` final | `30ceec1c2c858c2c729b51198ab9971f480eed33` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `mo` instead of `mb`: preview by the mover, battle moves its own. Mover: Salamence v1.6 `8b0896f8` with `salamence_v16_look.patch` and `salamence_v16_preview_time.patch`, both from `30ceec1c` | its session's tests; our matches; Elo 1864 ± 22 |
| Dragonite v1.14.1 | final; matches final | `669ed34fa3804d9d5fa88f9a904460c2aae04f43`, mover: Salamence v1.6 with `engine/patches/salamence_v16_look.patch` | without AMX; `results/tyranitar27/`, `28/`, `32/`, `salamence29/`, `30/`, `metagross9/` | `ladder/versions.json` on `main`; each `RESULTS.md` |
| Salamence v1.6 | final; matches with open sheets final (v. v1.14.1, Tyranitar v1.13, Metagross v0.3), closed v. Metagross v0.3 and Tyranitar v1.13 final | `8b0896f8ad117529aa256e08ba48906280168b40` | Without AMX: v1.5's `SAL_SET` plus `pvgrid=1`. With AMX leave `pvgrid` out (plays as v1.5 plus two rare repairs) | `salamence/docs/HANDOFF.md` on its branch |
| Tyranitar v1.14 | final per its session, sent to the integrator for merging; not yet merged or on the ladder; matches running | `fa6ba893b16a32d5bfe69de4699812d5dc7b65bd` (on `claude/bold-fermat-k1jrsz`) | v1.13 with its predictors of ladder players' moves and team previews refitted; match settings as v1.13's | its own test 48.9% ± 3.5 against v1.13, missing one of its conditions; the owner allowed it anyway |
| Tyranitar v1.13 | final since 01:42 UTC Dec 30; on both ladders since 02:19 UTC; `tyranitar30` to `33`, `metagross13`, `14` final | `b259b8a74de990c1cee66cba4e1f930a700ec943` (on `claude/bold-fermat-k1jrsz`) | v1.12 with its own network choosing the moves to search; match settings as v1.12's (`TYR_TURN` unset: ladder only) | Tyranitar's state file |
| Metagross v0.4 | on the normal ladder since 16:55 UTC Dec 30 (best of three stays on v0.2); `metagross15` to `17` final | `ef59aac25bc7c9cde8746a5eeb0a266ff4448a85` (on `claude/nice-allen-92zq92`) | v0.3 with `MG_SET` `pk=0.5` (preview expects, for half, what ladder opponents bring, from `metagross/nets/picks.json`) and an Imprison repair; same network n122 (sha256 below) | README; decisions 42, 43; Elo 1852 ± 23 |
| Metagross v0.3 | replaced by v0.4 on the normal ladder; `metagross9` to `14` final | `54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c` (on `claude/nice-allen-92zq92`) | network n122, sha256 `7995213d4e32e4b607d92602a352c7cd5904ca6639b4591aafac049f2ef03efc`; match settings in each `run.sh` and decisions 37, 38, 40 | Metagross's state file; its project has not tested v0.3 with open sheets |
| Tyranitar v1.12 | replaced by v1.13; matches final | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | `TYR_TRUST` v1.11's, in each `run.sh` | README |
| Dragonite v1.14, v1.13; Salamence v1.5, v1.4; older | replaced; matches final | v1.14 `57d75356`, v1.13 `c3614310`, Salamence v1.5 `79534031`; full ones in each `run.sh` | `results/<name>/run.sh`; these need AMX | README |

There is no Salamence v1.7 to match yet (as told Dec 29). All matches use the file of real teams without our 15 teams (checksum in
`setup.sh`). Sha256 of the engines' own network files are not recorded here, except Metagross's.

## Running now

**Tyranitar v1.14 against the newest three**, under the owner's standing request (decisions 4, 44). Without AMX. Set up in `0f0d4951b`
(`run.sh` files made by `tools/gen21.py` from v1.13's). Started 04:02 UTC Dec 31, expected about 12:00 to 14:00 UTC. Test games on this
machine were clean. At the time of this note none of the six match branches was on GitHub yet, so no games were pushed.

| Match | Seats | Sheets, games | Session | Compare with |
|---|---|---|---|---|
| `tyranitar34` | Salamence v1.6 v. Tyranitar v1.14 | open, 2,025 | `session_012Cc21WNMdR2BKbzHPgTsG8` | `tyranitar30` |
| `tyranitar35` | Salamence v1.6 v. Tyranitar v1.14 | closed, 2,250 | `session_012Cc21XAR4NWp3s68iQSgKQ` | `tyranitar31` |
| `tyranitar36` | Dragonite v1.14.1 v. Tyranitar v1.14 | open, 2,025 | `session_012Cc21Yc3StnHW91uQ3mimN` | `tyranitar32` |
| `tyranitar37` | Dragonite v1.15 v. Tyranitar v1.14 | closed, 2,250 | `session_012Cc21XD255dPKP2NoeBmjP` | `tyranitar33` |
| `metagross18` | Metagross v0.3 v. Tyranitar v1.14 | open, 2,025 | `session_012Cc21W7uDh5LywqKg9HJAi` | `metagross13` |
| `metagross19` | Metagross v0.4 v. Tyranitar v1.14 | closed, 2,250 | `session_012Cc21XPrgp4i6biS6Htyyh` | `metagross17` |

- Each on branch `claude/versus-<name>`; the command is in `RUNNING.md` and `results/<name>/run.sh`. A match cut off goes on as `RUNNING.md` says.
- **How to read, set beforehand:** pairing by pairing against v1.13's same match (`tools/fin3.py` open, `tools/fin2.py` closed). About no
  change is expected.
- **If v1.14 fails the integrator's checks:** stop the matches and tell the owner.

## Next steps

1. **Merge of `0f0d4951b`:** asked of the integrator, not confirmed (not in `main` at the time of this note).
2. **As each match reports:** "Finishing a match" below. Closed sheets only, add to `MATCHES` in `elo.py`: `('s16','t114', ...tyranitar35...,
   'salamence')`, `('d115','t114', ...tyranitar37...)`, `('m04','t114', ...metagross19..., 'metagross')`. Then refit, update the Elo page's notes,
   change the README's "Running since" to "Played", send the merge request and the results to the sessions.
3. **When another version of an engine is final,** match it against the newest of the others, without asking (decision 4). Dragonite's next
   v1.16 candidate is in testing, not final.

## Latest results and Elo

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

- **Salamence v1.5 fault:** a Zoroark on its own team can lead to an illegal move. Look at the fallbacks for teams with one.
- **Dragonite's movers:** v1.13's moves are Salamence v1.4's, v1.14's v1.5's (patched), v1.14.1's v1.6's (patched).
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
