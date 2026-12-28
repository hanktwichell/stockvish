# Integrator: decisions

Newest at the end. "Owner" means the owner said it; "session" means this session chose it. Entries up to Dec 27, 2026 were written down together on that day, so early dates are left out where they weren't certain.

## Standing rules from the owner
- **Site:** `main` is served as it is, with no build step. Results are updated about every 10 minutes. The version history stays on the site. Separate results pages by battle type.
- **Play:** Reg M-D only, except Ditto's random battles. Never offer open team sheets (best of three forces them). Always start the timer. 1-3 seconds a move, faster when the move is obvious; 8 seconds are allowed for team preview.
- **Always queue.** All bots should always be battling, because the data is what we need. No rule that stops a bot when its rating stands still. No new round when the account's 5-hour usage is above 97%.
- **Both ladders:** every engine plays best of one and best of three on its own account, but best of three gets one match at a time, because few people play it.
- **Any change in how a main bot plays needs the owner's yes before it plays.** Approved ahead: Tyranitar v1.12 and v1.13, Salamence v1.5, new Ditto versions at present settings. More computing, longer moves, new accounts, more shared memory and spending always need a new yes.
- **Names:** Stockvish is the engine; Dragonite, Tyranitar, Salamence, Metagross, Ditto and Garchomp are models. A new design gets the next whole number, an improvement 0.1. A number is given only after the tests pass, and never changes.
- **Dropping a team or style:** 126 losses in its 250 games.
- **Room codes:** the 567 private room codes in the older normal-ladder records stay. New private rooms get no link and no code.
- **Releases, tags and the Fair Play image** are the owner's to publish.

## Decisions
| Date | What | Why, and what was rejected | Who |
|---|---|---|---|
| before Dec 24 | One team and play style for 250 games, then the next | Enough games to compare. Mixing teams from game to game hides which one is good. Choosing the next team is left to the session | Owner |
| before Dec 24 | Compare rounds with Dragonite v1.5's games in the same hours, not by the shown rating | The whole pool's ratings drift from day to day | Session |
| before Dec 24 | Accounts with close ratings take turns searching | Showdown otherwise pairs them with each other, and those games teach nothing | Session |
| Dec 25 | Wrong items in the live opponent memories are corrected, and again every 3 hours | A swapped item was remembered as the owner's own; Dragonite v1.9 has the fix built in | Owner |
| Dec 26 | All pushes to `main` go through one lock, and a program takes in others' pushes every minute | The site refresher began to push to `main` too | Session |
| Dec 26-27 | Salamence v1.2, v1.3 and v1.4 play one shuffled round | They meet the same opponents in the same hours, so the comparison is fair. So far: v1.3 over v1.2 by 40 ± 81, v1.4 against v1.3 -7 ± 115: nothing shown | Session |
| Dec 27 | Tyranitar v1.11 on both ladders | Passed its tests and the practice games | Owner |
| Dec 27 | Ditto doubles v1.2; the singles engine is called Ditto singles v1.0 and plays without a limit | v1.2 mainly fixes two kinds of illegal move | Owner |
| Dec 27 | Metagross v0.3, with memory of opponents, on the normal ladder; best of three stays v0.2 | Memory gave +7.1 points against Tyranitar v1.8 (95% range 1.7 to 12.4), +1.1 against Dragonite v1.8 (-4.4 to 6.7). Not tested against v0.2 directly. It runs in Dragonite v1.9's ladder program, because older ones save swapped items wrongly and v0.3 trusts its memory fully | Owner; the program, session |
| Dec 27 | Test a combined bot on recorded games before building one | A vote of engines that make the same mistakes gains little and costs four times the computing. The rule is in `STATE.md` | Owner |
| Dec 27 | Engines are started through a script that finds a build this processor can run | After a restart on another machine, Salamence and Metagross died at every move | Session |
| Dec 27 | The ladder's settings, teams and client changes are copied to `scripts/ladder/setup/` at every save | They were only on this machine. Login details, opponent memories and raw games are left out: they are private | Session |
| Dec 27 | The combined bot isn't proposed on the first 2,000 positions; the test goes on with 3,867 new ones | Better than the best single engine by 0.38 ± 0.46 points a turn: not shown. The new positions are judged by themselves, by a rule set beforehand | Session |
| Dec 27 | Dragonite v1.12 may play 250 normal-ladder games with Team S + Basculegion + Regidrago after The Martyrs' round | The same team as v1.9's 159-91, so that mainly the engine differs | Owner |
| Dec 27 | Ditto singles v1.1 replaces v1.0 | 53.1% of 1,088 games against v1.0 (95% range 50.5 to 55.7), and it recovers quickly after a lost connection. Approved ahead by the owner's rule for new Ditto versions | Session |
| Dec 27 | Tyranitar v1.12 on both ladders | Passed its tests and practice (9-1, and 2-0 in best of three). Approved ahead. It starts with the team v1.11 was playing, so the two can be compared | Owner; the team, session |
| Dec 27 | The App's Play tab is live, on test runs by the App's own session | This machine is too busy for the tests that measure time. The other tests passed here; the live page was checked by playing two turns | Session |
| Dec 27 | The combined bot passed its rule, but isn't proposed yet: first the same positions with Tyranitar v1.12 | On 2,856 judged new positions (741 games) the average of the four engines beat Tyranitar v1.11 by 0.45 ± 0.31 points a turn and Tyranitar v1.11 with four times the time by 0.46 ± 0.36 (mean of two judges); the vote was worse than the average by 0.55 ± 0.33. But Tyranitar v1.12 alone gained about as much over v1.11. New rule, set before the run: the average with v1.12 in it must beat v1.12 alone on the same positions (mean of the judges, 95% range by game above zero); otherwise building it isn't recommended | Session |
| Dec 27 | Dragonite v1.12 merged and queued for its round | All tests pass, practice 10-2 without a fault | Session, on the owner's yes |
| Dec 27 | The combined bot isn't recommended; test it once more on games Tyranitar v1.12 can't have learned from | With v1.12 in it, the average was worse than v1.12 alone by 0.62 ± 0.31 points a turn (2,856 positions, 741 games), so it failed the rule. The test favours v1.12, though: its shipped networks also learned from ladder games of those days (`tyranitar/docs/STATE.md`), and the judges score against the real replies in them. It led v1.11 by 1.82 ± 0.42 here, but by 0.5 to 0.6 in its own tests on games kept apart. So this shows nothing for a combined bot, and doesn't prove that one is worse. Repeat with about 700 ladder games played after v1.12 was frozen, same rule | Session |
| Dec 28 | Ditto singles v1.2 replaces v1.1 | 51.3% ± 0.8 of 12,440 games against v1.1 in its session's test; 610 of 610 practice decisions here were the engine's own. Approved ahead by the owner's rule for new Ditto versions. Too small a gain to see in 500 ladder games | Session |
