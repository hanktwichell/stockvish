# The tracks of the mega swarm: rules for every session (Dec 30)

You develop one idea for `g3`, our bot (Salamence v1.6 plus `candidate/build/garchomp.patch`, battle network `r8`). Why, and what the others do: [`../docs/MEGA_SWARM.md`](../docs/MEGA_SWARM.md). Your brief: `N.md` here. The owner, Hank, asked for "mega swarm development" on Dec 30; the Garchomp manager approved six tracks; the builder (session_012Cc21XYDz7tqqmuCY71YFC) runs them. Report to the builder only, with the claude-code-remote `send_message` tool, priority `later`.

**Never**
- a pull request, a merge, ladder or public Showdown play, money, rented hardware, new sessions, secrets, player names, chat or raw replays in the repository, `@name` on GitHub, the names of AI models in commits or files (the attribution line your session is told to put at the end of a commit is no breach, nor the line `Co-Authored-By: Claude` that the runners write: it names no model).
- a push to any branch but your own, `claude/garchomp-track-N`. No force-push to anybody's branch.
- the five fixed opponents of the final test, in any game, fit or look: **Salamence v1.6** (`8b0896f8a`; you may change its code, that is what `g3` is, but don't play against it), **Dragonite v1.14.1** and **v1.15**, **Tyranitar v1.12** and **v1.13**, **Metagross v0.3**. Nothing is fitted on replies of Salamence v1.4 or on Metagross's network n122.
  - **One exception, the manager's (Jan 1, 21:32 UTC), for track 2 and this job only:** `candidate/final/tryall.sh`, once, after its spare runs of `switcher2`, to try the programs that play and read the final test. Trial seeds, development teams. Nobody looks at who won; `candidate/final/blind.py` takes the winners out of every row and log before anything is pushed. Only a failed part is repeated, each repeat logged. Nothing is chosen or argued from it except repairs of those programs. Track 2 doesn't work on the engine's play afterwards. Helpers and all other tracks stay away from the fixed opponents.
  - **Helpers 1 to 8 and `g4`'s strength test (the manager, Jan 2, 01:55 UTC):** they may play Salamence **v1.6**, no other fixed opponent, in `strength2try` (two units of four games each on development teams, after the real test; no winner kept or looked at, faults and clocks reported, nothing chosen from it, only a failed part repeated and that logged) and, only after the manager's separate go, in `strength2` (ten units each). They build and tune nothing. No track plays either.
- the 100 locked teams, or the 75 of the strength test (`../match/teams/try1.txt`). Development teams: `metagross/teams/dev.txt` in the bench tree.
- skipping or loosening a check to get a pass; working around a block. If something refuses, stop and write to the builder.

**The order**
1. `git fetch origin claude/youthful-thompson-ap1qo2`, work on your branch from that commit, everything of yours in `candidate/tracks/N/` (changes to `g3` as a patch file there; a changed bench program as a copy or patch there too). Run `candidate/lab/swarm/check.sh`: without AMX and VNNI say so at once and play nothing with a clock.
2. Read your brief, `../docs/STATE.md`, and what `../docs/LOG.md` (long, search it) and `engine/docs/ENGINE.md` say about your subject. **Check the brief against the code and the log yourself.** If the idea was tried already or the reasoning is wrong, that is a result: write it down and stop.
3. **Half a page, `candidate/tracks/N/PAGE.md`, committed and pushed BEFORE your first game**: what changes and in which function; the ceiling test and the real test, each with opponents by commit, number of games, seeds, command, what is compared with what, expected size of the interval; **the drop rule, saying for every number whether the middle or the upper or lower end must reach it**; what you expect; your odds. Send the builder one message with the commit. You needn't wait for an answer to start the ceiling test.
4. **The ceiling test.** It asks for the most the idea could give, with perfect knowledge or far more time. Over by **Dec 31, 18:00 UTC**. Fails: stop, write it down, report, done. That is a good result and the likeliest one.
5. Passes: report, then build the smallest real version and its test. That one only chooses. **Kept** is decided later by the builder in a second match on new seeds (16,000 games at one second against `g3`, 99%, unless your brief says otherwise); last start Jan 4.

**How we measure**
- Paired games, sides and teams swapped, 95% intervals by pairs (by runs where games are linked). Fresh seeds: track N uses 900000 + 10000 x N and up, each number once. Try a program first with a few games of a trial seed for faults only and don't read the score.
- One look, when everything is there. Raw files are committed (xz) before you look. No test is cut short, prolonged or played again because of its score.
- With a clock, nothing else runs on the machine, and at most two games at once on four cores. Prefer fixed steps where you can.
- Networks are judged by games, not by loss. 200 games prove nothing: ± 7 points.
- Keep `candidate/tracks/N/LOG.md`: time (from `date -u`), what you expected, what happened with its interval, kept or dropped. Plain words, bad news first, "not shown" is a result, never round up.
- No fan-out of agents: the usage allowance is shared by all sessions. Wait with one background command, not by looking again and again.

**Where things are**
- Bench (simulator, no Showdown): `candidate/lab`, set up by `setup.sh` there; build with `RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=DIR cargo build --release --bin NAME`. What each program does stands at its top.
- `g3` for real Showdown: `candidate/build/build.sh DIR`. Matches there: `candidate/match/` (`setup.sh`, `pairs.js`, `pairs.sh`); older engines are built by `candidate/final/setup.sh` with `OLD=1`, one by one if you need only some.
- `r8`: `swarm/r8.bin` on `claude/garchomp-helper-1` (sha256 `dcc70495...`): `gh api "repos/hanktwichell/vgc-engine/contents/swarm/r8.bin?ref=claude/garchomp-helper-1" -H "Accept: application/vnd.github.raw" > r8.bin`. The preview network `c128` (`aff47bdc`) is `salamence/nets/v15-preview.bin` in v1.6, `c64` (`46a47ab6`) `v15-battle.bin`. Helpers' branches are heavy: read single files this way, don't fetch them.
- Settings of `g3`: `BASIC` in `candidate/match/pairs.sh` plus `:w8=1`; harness specs in `candidate/final/play.sh`.
- Finished tests and their raw files: `candidate/results/phase1/`.
- Older engines you may play: Salamence v1.3 `c281c101`, Dragonite v1.8 `47d7aeb9`, Tyranitar v1.8 `dd989051`, Metagross v0.2 `7c52c5f2`, Metagross's search with its older network n76, the copy of ladder players and the rule-based player of `metagross/panel2`.
