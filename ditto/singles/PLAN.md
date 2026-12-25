# Ditto singles: [Gen 9] Random Battle

The owner's wish (Dec 25, 2026): two engines under Ditto, random doubles (`ditto/`, in play) and random singles (here), developed side by side.
The ladder is Showdown's `gen9randombattle`; goal 2700. On Dec 25 its first place stood at 2475, its 100th at 2215.

## What differs from doubles
- One Pokémon a side on the field, so a turn has at most 4 moves, 4 with Terastallization and 5 switches: 13 choices against hundreds. The search can go much deeper.
- Gen 9 rules: Terastallization, no Mega Evolution, 509 species. The library in `engine/` plays Champions doubles only; it lacks Terastallization, 278 of the species, 56 moves and 47 abilities.
- Long games: hazards, status, recovery and what is still hidden count for more, a single turn for less.

## Steps
1. **Simulator.** Candidate: the Rust package `pikapro` 0.3.0 (MIT, no unsafe code, no build scripts, a battle is plain data that copies), which says it follows Showdown draw by draw, with its random-team generator.
   Not relied on until our own test passes: the same seeds, teams and choices through it and through our Showdown copy, every log line equal. If it fails, write our own.
2. **Hidden information.** The foe's sets from the generator's own odds, narrowed by what it has shown; speed and damage seen are used too.
3. **Search**, Ditto's: simultaneous moves, one mix across several guesses, people's habits for the other side and inside the tree.
4. **Networks**: people's games first (public replays), then self-play.
5. **The harness**: protocol, tracker and ladder client for singles (`engine/harness` belongs to the Dragonite session).
6. **Tests** against simple players, then foul-play or another public bot if its licence allows, then the ladder, when the owner agrees.
