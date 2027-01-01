# Hand-over: Garchomp `g3` for an early ladder test

For the integrator, who starts it. **The fault check has passed; your timing check has to pass before it plays** (below). The owner's words, Dec 31, 03:28 UTC, in the manager's session: "yeah put it on stockvishy or stockvish bot, whichever isn't playing as ditto". **The account: Stockvish Bot,** after Dragonite v1.15's 250 games there (the owner to the integrator, Dec 31: "stockvish bot"; recorded in `ladder/docs/STATE.md`, 9e5cbba5e on main). Order: timing check, practice game, first ladder game. The games don't count toward the final test.

**New on Jan 1, 04:32 UTC, the owner in the manager's session:** "put that early build of garchomp back on stockvish bot. make sure it appears on the elo ladder. as we update garchomp engine, keep replacing the engine playing on the account with the latest version". So `g3` goes back with the same team and settings and without the limit of 250 games, and later builds replace it there. `g4`: [`LADDER_G4.md`](LADDER_G4.md). Still not covered: other accounts, tournaments, best of three, the shared memory.

## What it is

Salamence v1.6 (`8b0896f8a`) with our patch and our battle network `r8`. On cloud machines with AMX it beat v1.6 by 0.8 ± 0.7 points (50.78 ± 0.68, 16,000 games; won by `0afe0c6af`, carried over to `g3`). **On a machine like the ladder's no gain is shown** (50.66 ± 0.69 in the simulator). Nothing is known about people.

## Build

| | |
|---|---|
| Source | branch `claude/youthful-thompson-ap1qo2`, commit `81cc5b2d5` or later |
| Command | `PORTABLE=1 bash candidate/build/build.sh DIR` (makes the worktree `DIR`, applies the patch, builds, runs two tests) |
| Patch | `candidate/build/garchomp.patch`, sha256 `c1810801c1da106dfad9b8de55098afd1be4b11e908c037c0b65a5ed458af714` |
| Program | `DIR/salamence/target/release/salamence-engine`, x86-64-v3 |
| The same file as in the clean games | with `DIR=/root/swarm/vs/g3p` and rustc 1.100.1 its sha256 is `780c3ff3cfd1b506f0b6b34780af96820f7a70e366d993deb41165948b94dc86`. In another folder the sum differs, because the folder's name is in the program |

- Keep `DIR`: the program reads `v15-preview.bin`, `ladder.bin` and `habit.json` from `DIR/salamence/nets/`.
- **Use the harness of this folder** (`DIR/engine/harness`, with your ladder changes on top). Only it knows `again=`.
- **The portable program plays the same:** on 2,050 recorded turns and 202 previews, with the same seed, a fixed number of steps and no tiles, it gave word for word the answers of the program built for one processor ([`same.txt`](../results/phase1/portable/same.txt)).
- One portable file is enough. The fast paths are chosen when it runs, so it also starts after a change of processor. **After such a change, time it again before it plays on.** Without `avx512_vnni` it still plays, but slower.

| Network | From | sha256 |
|---|---|---|
| battle, `r8.bin` | branch `claude/garchomp-helper-1`, `swarm/r8.bin` (995,327 bytes) | `dcc704956d2e2880a12dd88f2e7b560e964c76914449b9a733aefa9880032311` |
| preview, `v15-preview.bin` | in `DIR`, nothing to do | `aff47bdcae883605ced02d1a5b97aec56da1e6cf89dfba33d7b7db116b26cfb7` |

## Settings

`path=` is [`candidate/ladder/engine.sh`](../ladder/engine.sh), with three variables set before your client starts:

```bash
export ENGINE=DIR/salamence/target/release/salamence-engine R8=/path/to/r8.bin REC=/path/to/recordings
```

It sets `SAL_NOTILES=1`, the network and the settings of the clean games, and starts the unchanged program. **`REC` is an empty folder outside the repository.** Everything the harness tells the program is copied there, one file for each start: that is what the counts below are made from. Without `REC` it refuses to start; if the copy can't be written, the program plays on and says so in its error output. **Before the first ladder game, play one practice game with your own client on a local server, not on the public one; after it and after the first ladder game, look for the new file:** `grep -c "^go " REC/*.txt` has to give at least the number of our choices in that game (more if one was asked again). A round without recordings can't be read later. Expect about 0.1 MB a game. The files name rooms and sets, no players, and stay on your machine.

Closed sheets, the normal ladder:

```
eng:2000:cts:pv=6800:ad:mem=MEMORY:mw=0.9/8@0.8:own:op:bk:tp=DIR/engine/data/teams_md.json:again=700:path=candidate/ladder/engine.sh
```

Open sheets, for completeness; not part of this test:

```
eng:2000:ots:pv=6800:ad:mem=MEMORY:mw=0.9/8/0.35@0.8:own:op:again=700:path=candidate/ladder/engine.sh
```

- 2 s a move, 6.8 s a preview. `SAL_NOTILES=1` stays set, so that it plays as tested on any processor.
- **`pvgrid=1`** goes at the end of `SAL_SET` only if the timing check asks for it. No clean game was played with it, so I play 100 first.

## Memory of opponents: a file of its own

- `MEMORY` is a new file that starts empty, for example `ladder/garchomp-g3/mem-g3.json`. **Not `shared/mem-shared.json`**: using that needs the owner's own yes. No `by=` in the line; that is for shared files.
- What it holds: for each opponent's name and six Pokémon, the number of games and wins, the sets they showed, what they led and brought, their first turns, and our own plans against them. It has players' names, so it never goes into the repository.
- **Proof that nothing else is read:** two games with these settings under `strace`, every opened file listed. Apart from code, Showdown and the system, the player opened its own memory file, `teams_md.json`, `dex.json`, `usage.json`, `synth_sets.json` and the four network and habit files. No other memory. You can check it again on your machine: `strace -f -e trace=openat`, then look for `mem`.

## Before the first clock

Your client starts a new program for each game when it plays from a list of teams (`client-v1.7.js`, `playerFactory`), so each game's preview includes the start. On cloud machines, 164 previews of a freshly started program took 6.84 s in the middle and 7.02 s at most. The first start after a restart also reads the files from disk, so do this once before the first search:

```bash
printf 'isready\nquit\n' | REC= candidate/ladder/engine.sh
```

## Memory use

Measured every 5 s in the clean games: at most 220 MB for one engine program and 277 MB for the node process that runs a whole match. With 10 games at once and a program for each, count on about 2.2 GB for the programs.

## Two checks before it plays

1. **Fault check, mine:** 600 games of this program against itself in real Showdown, without tiles, with these lines. Passes without any illegal move, stand-in move, timeout or crash, no move over 3 s, no preview over 8 s. **Passed on Dec 31, 04:46 UTC:** 600 games, half closed and half open, 12,950 moves, no fault, no refusal; slowest move 2,234 ms, slowest preview 6,991 ms (raw: `candidate/results/phase1/cleann/`). Two games at once on four cores, nothing beside them; the programs were warm before their first preview. Your timing check covers what this one doesn't: your processor, the live games beside it and a new program for each game.
2. **Timing check, yours, no game played:** your 18 recorded previews and 38 recorded moves, beside the live games, a new program for each preview, counted from its start. If the middle preview has fewer than 20 searches or one takes over 7.5 s: `pvgrid=1`, and write down that it plays so. If a move takes over 3 s or a preview over 8 s even then, it doesn't play.

## The round

- **Team:** `d-00` (Team S with Dragonite's spreads), which v1.14.1 and v1.15 play on the same ladder. Neither its six nor `team-00`'s is among the 100 locked teams of the final test; the most they share with one is two Pokémon.
- **250 games on the normal ladder, whatever the score.** Then stop and read, by what stands here. *(Dec 31's round, played and closed. Since Jan 1 there is no limit; that round's reading stays as it is, later games aren't added to it.)*

## What it answers (fixed on Dec 31, before the first game)

1. **Faults.** Illegal moves, stand-in moves, crashes, timeouts, moves over 3 s, previews over 8 s. **Any one stops play until it is mended.** Refusals for something hidden are listed, not counted as faults.
2. **How well it reads opponents.** How often its first guess is right, each with a 95% interval drawn over opponents, not games:
   - their move: the likeliest choice in its forecast against what both of their Pokémon showed. Turns where they had no choice, or where what they chose stayed hidden, are left out and counted;
   - their two leads;
   - their leads and back two together, only in games where all four were seen.
3. **Three groups apart:** accounts with Showdown's bot rank; accounts without it; not known. "Without the rank" isn't proof of a person, and the report says so. First meetings and later ones apart, too.
4. **To compare with:** the same program, recorded and counted in the same way, against our human-like player in real Showdown (`candidate/ladder/compare.sh`, 200 games, closed sheets, every one a first meeting, development teams; read on Dec 31, 05:32 UTC): **move 21.8% [18.8, 24.7]** of 937 turns, **their two leads 13.0% [8.3, 17.7]**, **leads and back two 5.0% [2.0, 8.1]** (`candidate/results/phase1/ladderref/`). In 206 of the 937 turns, what they did wasn't in our forecast at all. That player is a model of people, not a person, so a difference to the ladder says how people differ from it, not that we got better or worse. The simulator's older ones (12% against the model of ladder players, 34% against Salamence v1.1) **can't be compared**: there the target and the Mega Evolution had to be right too. Here they don't count, because the harness reports only the move or the switch.
5. **What the move count can't see:** only turns where both of their Pokémon showed what they chose. One that we knock out before it moves shows nothing, so turns that went well for us are missing more often.

- **No claim about strength.** With 250 games a side only a difference above about 9 points means anything. The score is written down and decides nothing.
- **Nothing is tuned on the score.**
- **The counting**, on your machine after the last game, never beside a live game:

```bash
R8=/path/to/r8.bin bash candidate/ladder/reads.sh DIR REC OUT
```

```bash
python3 candidate/ladder/reads.py --who WHO.tsv OUT/*.jsonl
```

  `reads.sh` asks a second program (`g3` with a patch that only prints) the same questions, with the same time. Its dice are new, so a close first guess may differ from the one of the game. `WHO.tsv` has one line a game in the order played: room, a code for the opponent, and `bot`, `none` or `unknown`. Only the printed totals leave the machine.
- The counting was tried on 101 recorded games of our own and on 4 through this very `engine.sh`, **not on older ladder games**: nobody recorded what the engine was told in those.
- No names, chat or raw replays in the repository.
