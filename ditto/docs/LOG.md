# Ditto's log

## Dec 24: from Dragonite's random mode to a program of its own
- **Simulator** (engine/): 18,000 of 18,000 random-choice games end as on Showdown (Dec 15's sets), 6,000 of 6,001 on Dec 24's, the one fixed
  (a flinch stays on a Pokémon that has already moved, so an Instruct then fails).
- **First version** (commit 37fb2d568, Dragonite v1.8's networks), 1 s a move: 60 of 64 against the heuristic player. The search's first pass
  took 2.5 s of a 1 s move; sized to the time it takes 1.05 s and won 70-50 (58.3% [49.4, 66.8]) against the build before.
- **Names**: the log writes trims, flower colours and creams (Furfrou-Dandy, Florges-Blue, Alcremie-Salted-Cream) the engine doesn't
  know: one game in ten fell back to the simple player. They are mapped to the generator's entry now, on both sides, and a test
  sends all 329 names through the engine.
- **People here aren't Reg M-D's.** On 372 held-out ladder games (13,467 choices), v1.6's human model scores 1.759 a choice and names the
  exact joint choice first 18.1% of the time; the same model adapted on 1,592 other games 1.603 and 21.3%. With 7,330 games
  and a looser hold to the old weights (`--l2 0.00005`): **1.530** (the best single guess right 43.4% of the time, from 37.5%). More games still help; looser than that
  adds nothing.
- **Who is winning**, on 21,548 turns of people's games: Dragonite's network 0.5716 (68.1% called), the linear one 0.6248, one trained from scratch
  on six-a-side self-play 0.5696 (68.5%).
