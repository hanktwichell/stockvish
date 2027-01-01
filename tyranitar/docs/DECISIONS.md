# Tyranitar: decisions

Added to at the end; an overturned decision gets a new entry that names it. "Recorded 2026-12-27" means the date it was made is not recorded.
Evidence for the versions is in [PLAYER.md](PLAYER.md).

## Recorded 2026-12-27: a second engine, Tyranitar (owner)
- What: build it from scratch; its strength to come from team-building spreads tuned to the ever-changing meta; stronger than Dragonite. The owner named it.
- Why: the owner's brief; reason not given beyond it.

## Recorded 2026-12-27: keep improving; a near-even version may go on the ladder (owner)
- What: keep improving. A version close to even within the error may go on the ladder anyway (said for v1.5).
- Why: reason not given.

## 2026-12-25: judge positions with a larger network, taught largely by Salamence's (v1.9, session)
- Why and evidence: Salamence's judged winners much better; v1.9 beat the build before it 899-701. Overturned by the next entry.

## 2026-12-26: teach the judge by results, not by another engine's opinion (v1.10, session; replaces the entry above)
- Evidence: smaller error against played-out win chances; 849-751 against v1.9 at 2 s a move.
- Rejected: several changes that won at 0.5 s a move and not at 2 s. Lesson: test at the time it will play with.

## 2026-12-27: always the likeliest action; predictions inside a turn only on the ladder; a larger judge (v1.11, session)
- Why: better judges alone came out even. Playing the favourite was the gain (+4.6 ± 2.5 points a game). Predictions in a turn's search hurt a
  little against engines and are worth about +1.0 points a turn on the ladder, so `TYR_TURN` is a ladder setting (0.95 there, unset otherwise).
- Evidence: 888-712 against v1.10; no better on real ladder turns.
- Rejected: drawing from the mix in a turn; real dice in the first turn's game; a Protect bonus; a wider first game.

## Recorded 2026-12-27: run v1.12, v1.13 and v1.14 as a chain without asking in between (owner)
- What: each is sent to the Integrator session when it passes, put on both ladders when the Integrator merges it, then the next is started.
  Nothing after v1.14 is authorised.
- Why: reason not given.

## 2026-12-27: pass rule for these versions (session, told to the owner)
Against the previous version:
1. Beats it at 2 s a move over open and hidden games together and isn't behind in either: up to 3,200 fresh games, half open and half hidden,
   scored only at 1,600 (needs z >= 2.80, about 53.5%) and at 3,200 (z >= 1.977, about 51.75%).
   For v1.12 a second way to pass this point, announced before any results: win chance on real ladder turns up by more than the error margin with
   no judge clearly against it, **and** not behind v1.11 in games with the exact ladder setup.
2. No worse than the previous version against Salamence v1.0 and Dragonite v1.7 on the same games.
3. Unit tests and ladder safety checks: no errors, illegal moves, fallbacks or slow moves over 420 games.

If it fails it is not sent, and the owner is told why. Why this rule: reason not given.

## 2026-12-27: refit both predictors with every version and weigh the newest games more (session)
- Why: the ladder changes; the picks predictor fitted on 7,439 older games had gone stale (surprise 4.09; refitted 3.12; even guessing 4.41).

## 2026-12-27: don't tell the turn predictor who the opponent is or its exact team (session)
- Why: surprise 1.880 against 1.895, not worth it, although 90% of ladder games are against ten opponents.
- Not tried: averaging several predictors.

## 2026-12-27: a best-of-three predictor only if clearly better on the newest best-of-three games (session)
- Why: that ladder has open team sheets and the predictors never learned from it. Rule set before fitting.

## 2026-12-27: add `press`, a 0.05 bonus for winning sooner, to the v1.12 candidate (session)
- Why: v1.11 dawdles in won games. Against a random player: mean turns 5.13 to 4.58, games over ten turns 14 to 3 of 600, lost 4 to 1.
- State: in the candidate only (not pushed); it stands or falls with v1.12.

## Recorded 2026-12-27: leave the live opponent memory files alone for now (who decided: not recorded)
- Why: whether to correct them after an old memory bug is a question waiting for the owner, via the Integrator.

## 2026-12-27: a pair of predictors for each ladder, chosen by `TYR_LADDER=open` (v1.12 candidate, session)
- Why: each ladder does best with its own. A joint picks predictor scored 3.28 against 3.12 on the normal ladder (surprise, lower is better).
- The best-of-three pair is fitted on both ladders' games with best of three weighted more. On the newest 1,749 games: turns 2.134 to 1.924, picks
  3.776 to 2.724; on 5,396 turns +1.01 ± 0.34, +0.67 ± 0.30, +1.23 ± 0.43 points a turn over v1.11's settings (three judges). This meets the
  entry "a best-of-three predictor only if clearly better".
- Rejected: one joint pair for both ladders.

## 2026-12-27: v1.12 counts on the ladder's predictors from the start: `TYR_TRUST=0.9/0.02/0.05/0.95` (session)
- Replaces v1.11's starting trusts for this candidate (normal 0.65/0.05/0.2, best of three 0.3/0.05/0.5); `TYR_TURN=0.95` stays.
- Why: on 12,493 unseen turns 0.9 was even or slightly better than 0.65 (+0.12 ± 0.13, +0.13 ± 0.13, +0.01 ± 0.19 points a turn), meeting the
  rule set before the run.

## 2026-12-27: ship networks refitted on everything, the test games included (session)
- Why: predictors go stale within days. Consequence: scores on those games no longer count for the shipped files.

## 2026-12-27: the v1.12 candidate is frozen and its pass checks started (session)
- Same pass rule as above. Its first half by the second route (gain on real ladder turns, no judge against) is met on both ladders; games against
  v1.11 with the ladder setup, against Salamence and Dragonite, safety checks and unit tests are still to come.

## 2026-12-27: v1.12.0 passes and is sent, with the lean against Salamence disclosed (session)
- Why: every part of the rule set beforehand is met. Salamence is -3.6 ± 4.1 over 960 games, inside the margin fixed beforehand; Dragonite
  +0.6 ± 4.0; against v1.11 422-378 of 800 (not behind); no errors in the safety games; tests pass.
- Not claimed: stronger against engines, or proven ahead in games. The gain is on replayed real ladder turns.
- Handed over as `fb5280ef8` with `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95` on both ladders and `TYR_LADDER=open` on best of three only.

## 2026-12-27: v1.13 starts by checking the Salamence loss (session)
- What: once v1.12 is on both ladders, first find out on fresh games (v1.12 against v1.11) whether the loss is real, and whether `press` or the
  new `ladder.net` causes it. Then refit the four ladder networks, habits of individual opponents in memory, and so on.
- Why: both halves of the Salamence games lean the same way, only just inside the margin.

## 2026-12-27: recheck the Salamence loss at once, then test its cause (session; moves the step before it earlier)
- What: the check planned as v1.13's first item was run before v1.12 reached the ladders. New games (960 each): -2.1 ± 3.8 (open -5.2 ± 5.7,
  hidden +1.0 ± 4.8); with the first 960, -2.9 ± 2.8. Read as: a small loss likely, in open sheets; not proven by the new games alone.
- Cause test: v1.12 without `press`, and v1.12 with v1.11's `ladder.picks`, open sheets. Why the picks and not `ladder.net`: with `TYR_TURN` unset
  only preview predictions act. This corrects the previous entry, which named `ladder.net`.
- Why run it now: reason not given.

## 2026-12-27: engine matches play v1.12 with the same settings as v1.11 (session, asked of Versus)
- What: `TYR_TRUST=0.65/0.05/0.2/0.95`, `TYR_TURN` and `TYR_LADDER` unset; not the ladder's new trust.
- Why: with `TYR_TURN` unset the trust acts only at preview, and the comparison should be like for like.

## 2026-12-27: open sheets against engines is a theme for v1.13 (session)
- Why: the likely Salamence loss is in open sheets, and Versus found v1.10 behind Metagross v0.2 with open sheets (45.7% ± 2.1) but ahead hidden
  (57.0% ± 2.2).

## 2026-12-27: v1.13 starts, with this plan (owner authorised the version; plan by the session)
- Authorisation: send it to the Integrator when it passes, both ladders when merged, then v1.14; nothing after that (as in the chain entry above).
- Plan: (1) finish the cause test and repair the open-sheet Salamence loss if a cause shows; (2) refit all four ladder networks on the newest
  games; (3) individual opponents' habits in memory; (4) the likeliest pick at preview on best of three; (5) open sheets against engines.
- Why: ladder networks go stale in days; Metagross beat v1.10 with open sheets. Reason not given for (3) and (4).
- Pass rules: as before, unless others are announced before the first result.

## 2026-12-27: make the load-sensitive test robust without weakening it (session)
- Why: `a_long_game` (300 ms of clock time) failed twice for the Integrator at lowest priority on a crowded machine and passed at normal priority.

## 2026-12-27: don't chase v1.12's Salamence loss further with small tests (session)
- Evidence: open sheets, the same 960 games: v1.11 47.3%, v1.12 42.7% (-4.6 ± 4.0); without `press` +1.9 ± 3.9 over v1.12, with v1.11's
  `ladder.picks` +2.9 ± 4.1. No single culprit shown.
- What: Versus's 2,000-game v1.12 matches will measure the size. This closes item 1 of the v1.13 plan without a repair.
- Rejected: more small cause tests.

## 2026-12-27: screen the likeliest pick and no predictions at team preview (session)
- Why: in the best-of-three preview replay the likeliest pick was worth +1.13 ± 0.47 points a game when nothing is predicted (875 games), only
  about +0.2 when predicted.
- Rule, set beforehand: a screen only; a winner must be confirmed on fresh games. Known risk: a fixed pick can be exploited by an opponent that
  remembers ours.

## 2026-12-27: give `a_long_game` 3 s instead of 300 ms (session)
- Carries out the entry on the load-sensitive test; the checks are unchanged. In the v1.13 working copy only, not pushed.

## 2026-12-27: likeliest pick and no predictions at preview, only for open sheets against engines, if confirmed (session)
- Screen (v1.12 against Salamence, 480 paired games a cell): likeliest pick open +5.0 ± 5.7, hidden -3.1 ± 5.6; no predictions open +5.6 ± 5.5,
  hidden -1.7 ± 5.7; both open +8.1 ± 5.6, hidden -3.8 ± 5.7.
- What: both together go into v1.13 for open-sheet matches against engines, and only if they gain more than the 95% error on 960 fresh games. Rule
  fixed before the results. Hidden sheets stay as they are.
- Why the caution: best of six comparisons, and the baseline was unusually low in that set.

## 2026-12-27: drop the likeliest pick with no predictions at preview (session; closes the previous entry)
- Evidence: 960 fresh open-sheet games each against Salamence v1.0: v1.12 50.5%, the change 49.9%, -0.6 ± 3.9. The screen had shown +8.1 ± 5.6.
- What: preview stays as in v1.12.

## 2026-12-27: stop hunting small gains against Salamence v1.0; measure where there is room on the ladder (session)
- Why: 480-game sets swing a lot (v1.12 open 41.2% on one set, 50.5% on another), so small screens mislead. This also makes v1.12's supposed
  open-sheet loss less certain; Versus's matches decide it.
- What: for v1.13, measure with `replies` on real ladder turns where there is room left (thinking time, foreseeing), then refit the four ladder
  networks on the newest games.

## 2026-12-27: v1.13 drops individual opponents' habits and longer thinking; effort to the judge, then teams and spreads (session)
- Replaces items (3) and part of the measuring step in the v1.13 plan above.
- Evidence, 3,080 unseen ladder turns, points of win chance a turn: 200 to 1000 ms a choice -0.1 to +0.2 (nothing outside the error); memory of
  earlier games 0.0; knowing the exact action +7.0 to +8.5, not reachable, as the busiest accounts repeat a first-turn action only 15-38% of the time.
- Predictors get only their standing refit: on 1,642 newer games they hold well (moves 1.920, picks 2.934).

## 2026-12-27: delete the self-play positions `S/op/tr*.pos` (session)
- Why: disk space. They were listed as costly to make again; `S/v11/g` and `S/v11/vs` are kept.

## 2026-12-27: a judge of `jE`'s kind goes into v1.13, `jD`'s doesn't (session)
- Rule, set before looking: only the two neutral judges count (the first engine's, played out); in if their average is above zero and neither is
  clearly negative.
- Evidence (9,228 unseen turns, over v1.12's settings): `jE` +0.11 ± 0.15 and +0.16 ± 0.23 points a turn; `jD` -0.08 and -0.07.
- Not proven: it only makes a candidate. Final recipe (`jS`): `--teach judge.net --init judge.net --share 0.5 --lr 0.0002 --epochs 3` on the ladder,
  newest (twice), best-of-three and `n5` (three times) positions.

## 2026-12-27: the v1.13 candidate is frozen; its pass rule is v1.12's, announced to the user before results (session)
- Candidate: new `judge.net`, four refitted ladder networks, `a_long_game` at 3 s. No search code changed; same ladder settings as v1.12.
- Rule: (1) beats v1.12 at 2 s a move (1,600 games at z >= 2.80, 3,200 at z >= 1.977, not behind in open or hidden), or gains on ladder turns after
  19:21 UTC Dec 27 by more than the error with no judge clearly against and isn't behind in 800 ladder-setup games; (2) no worse against Salamence
  and Dragonite on the same games; (3) tests and ladder safety.

## 2026-12-27: v1.13's ladder-turn route is closed for `cand13`; it can pass only by winning the direct match (session)
- Result: against v1.12 in 800 ladder-setup games 385-415, 48.1% ± 3.5 (open 51.2 ± 4.9, hidden 45.0 ± 4.9), 0 errors. Within the error.
- Why closed: the rule announced beforehand said "without falling behind v1.12 in the ladder setup" and gave no error margin. It fell behind.
- Rejected: adding a margin after the result.
- What is left: beat v1.12 in the 2 s match `m13` (1,600 games at z >= 2.80, else 3,200 at z >= 1.977; not behind in open or hidden), plus
  conditions 2 and 3 of the rule above. The replay on newer ladder turns is only information.
- If it fails: not sent, the owner is told why, and work goes on with a new candidate.

## 2026-12-28: `cand13` failed and is not sent; the extension to 3,200 games is not run (session)
- Result against v1.12: 798-802 of 1,600 at 2 s a move (49.9% ± 2.4, z -0.10, open 50.0, hidden 49.8). Condition 2 was met (Salamence -1.1 ± 3.9,
  Dragonite -1.5 ± 3.9), condition 1 was not.
- Why stopped at 1,600: passing would have needed about 53.6% in the next 1,600. Stopping early can only make passing harder, not easier.
- What: the queue and safety games are stopped; v1.12 stays in play; the number v1.13 goes to the next candidate that passes.
- Lesson: the refitted judge and predictors showed small gains on replayed ladder turns and none in games.

## 2026-12-28: next, hidden sheets against Salamence v1.4, not another judge refit (session)
- Why: it is the clearest weakness (v1.12: 44.8% ± 2.2 hidden, 48.4% ± 2.2 open); the judge refit gained nothing in games.
- First step: a test of how much knowing the sheets would gain.

## 2026-12-28: screen a repair of the guessed sets, and the ceiling of knowing the sheets (session)
- Why: the first step on hidden sheets against Salamence. Arms against Salamence v1.5, which never sees our sheet: v1.12; v1.12 with Salamence's
  repair of the guessed sets (`mend`); v1.12 seeing their sheet (a ceiling, not a candidate). 960 games each, the same games.
- Rule, fixed beforehand: a screen, not a pass check. `mend` goes to a fresh confirmation (new seeds) only if ahead of v1.12, and into a candidate
  only if that holds. If seeing the sheet is not clearly ahead, work on set guesses is dropped.

## 2026-12-28: drop the set repair and work on hidden-set guesses (session, by the rule fixed beforehand)
- Evidence, 960 games an arm against Salamence v1.5: v1.12 45.7%; with the repair 44.9% (-0.8 ± 4.0); seeing their sheet 48.6% (+2.9 ± 4.0).
- Why: the repair is not ahead, and even seeing the sheet is not clearly ahead.

## 2026-12-28: next, teams and stat-point spreads for the current ladder field (session)
- Why: it is the owner's original brief.
- First step: find which of our teams do worst against what the ladder brings now. The test and its pass rule are fixed and told to the owner
  before any result.

## 2026-12-28: how a new team is chosen and passed, fixed before any Showdown result (session)
- Field: teams our bots met. Tune and choose on those up to Dec 27 06:00 UTC, test only on those after it.
- Screen: Team S and five candidates (`N1`-`N5`), v1.12 at 0.5 s, 480 games each on the same games against Dragonite v1.7 with the test teams,
  hidden. Only the best goes on, and only if ahead of Team S.
- Pass: the same 1,600 new games (new seeds) as Team S, ahead by more than the 95% error, no errors.
- The engine's play stays v1.12's, so v1.13 would then be a team update; the owner is to be told.
- Caution: Milotic in Team S gained in the same kind of test and showed nothing on the ladder; the ladder has the last word.

## 2026-12-28: `N2` goes to confirmation; the other four candidates are dropped (session, by the rule set beforehand)
- Screen, 480 games each on the same games, Team S 59.6%: `N1` +1.2 ± 6.2, `N2` +8.5 ± 5.8, `N3` +1.0 ± 5.9, `N4` +4.2 ± 6.1, `N5` -7.9 ± 6.3.
  `N2`'s lead is inflated by being picked as best of five.
- `N2`: Heatran (Shuca Berry), Floette-Eternal (Floettite), Sneasler (Grassy Seed), Rillaboom (Assault Vest), Basculegion (Focus Sash), Salamence
  (Salamencite); sets in [STATE.md](STATE.md).
- Confirmation: `N2` and Team S, the same 1,600 new games each (seeds 9101-9140); passes if ahead by more than the 95% error, with no errors. If it
  passes, v1.13 is this team with v1.12's play; if not, the owner is told and it is not sent.

## 2026-12-28: a passing `N2` is v1.12 with a new team, not v1.13 (suggested by the Integrator, agreed by the session, 09:35 UTC)
- Replaces the "v1.13 is this team" and "v1.13 would then be a team update" parts of the two entries above about `N2` and new teams.
- Why: the engine is unchanged, and the site compares versions and teams separately. No version bump; v1.13, and the owner's approval for it on both
  ladders, stays reserved for the next engine version that passes.
- If `N2` passes: add it to `teams/ours.txt` and the docs, tests and a short safety run, push, send the Integrator commit, team file, spreads and
  result. The Integrator chooses teams for normal-ladder rounds (it says the owner left that to it). Best of three with a new team needs the owner's
  yes first. If it fails: send the Integrator the result; no ladder.
- On the ladder, compare its round with v1.12's Team S round (158-92), as only the team differs.

## 2026-12-28: v1.13 starts by finding why test gains don't show on the ladder (session)
- Why: over 500 ladder games v1.12 isn't shown ahead of v1.9 to v1.11 (with Team S, minus v1.9 = -76 ± 96; with Team A-Volcarona, minus v1.11 =
  -17 ± 75), and it is clearly behind Salamence v1.4 with Team S Snow (-156 ± 88), though self-play and simulation showed gains.
- What: do this before training anything else.

## 2026-12-28: measure the next engine work against Salamence v1.5 (session)
- Why: in Versus's matches v1.12 scored 43.8% ± 2.3 open and 42.5% ± 2.2 hidden against it; it is the strongest engine we have been matched with.
  Against Dragonite v1.13: 49.6% ± 2.3 open, 47.7% ± 2.0 hidden.
- Replaces Salamence v1.0 as the Salamence to measure against in new work. Rules already fixed for running tests are not changed.

## 2026-12-28: `N2` failed its confirmation and is not sent (session, by the rule set beforehand)
- Evidence: the same 1,600 new games each, Team S 62.6%, `N2` 63.4%, +0.9 ± 3.3, 0 errors.
- What: not in `teams/ours.txt`, no ladder; the Integrator was told.
- Lesson: the screen's +8.5 ± 5.8 was mostly picking the best of five; quick-game gains didn't carry over to Showdown.

## 2026-12-28: v1.13 is engine work, starting with a diagnostic on the judge (session)
- Why the engine and not teams: with the same team on both sides Salamence v1.5 beats v1.12 95-55 with hidden sheets; the team change showed nothing.
- What: put Salamence's published network in as the judge inside our search and play v1.12 and Salamence v1.5. Clearly stronger: our judge is the
  limit, and we train our own on much more self-play. Not: the limit is search or predictions. The swapped engine is not a release candidate.
- This puts the diagnostic ahead of the earlier "first find out why test gains don't show on the ladder", which stays open.
- To do before the run: record the reading rule and command.

## 2026-12-28: compare the judges directly instead of swapping Salamence's into our search (session; replaces the plan above)
- Evidence, log loss on real ladder positions, difference from ours (0.4192 best of one, 0.4594 best of three): Salamence `v15-battle` +0.0010 ± 0.0056
  and -0.0104 ± 0.0078; `v15-preview` -0.0066 ± 0.0061 and -0.0140 ± 0.0076; averages with ours -0.0043 to -0.0137.
- What: ours is about as good on best of one and a little behind on best of three, so the judge doesn't look like most of the gap. The swap is not run.
- Why the direct comparison was preferred: reason not given.

## 2026-12-28: split the gap to Salamence v1.5 into preview, moves and speed (session)
- What: 800 games an arm in Salamence's arena, open sheets: same random fours at equal time; the same with Salamence at a quarter of the time; own
  previews. No pass mark.
- Reading, set beforehand: moves near 50% but whole clearly below means preview; moves clearly below means moves; fast much better than moves means
  search speed matters.

## 2026-12-28: our moves are not the gap at 0.5 s; test Salamence's real preview and longer thinking (session)
- Evidence, 800 games each, open sheets: same random fours 49.2% ± 2.9; Salamence at a quarter of the time 52.5% ± 3.1; own previews (its battle
  network) 47.9% ± 3.0. Versus had 43.8% with open sheets.
- What: (1) own previews with Salamence's wide preview network and 8 s; (2) same random fours at 2 s a move. No pass mark.
- Reading, set beforehand: the first clearly below 47.9% means work on our preview; the second clearly below 49.2% means work on our search at 2 s;
  neither means memory or the harness, to be checked next.

## 2026-12-28: Salamence's wide preview network isn't shown to be the cause (session, by the reading set beforehand)
- Evidence: 800 games with own previews, its wide preview network and 8 s: v1.12 46.8% ± 3.0, not clearly below 47.9% ± 3.0 with its battle network.
- What next: the 2 s arm. If it isn't clearly below 49.2% either, check memory of earlier games in a match and the harness setup.

## 2026-12-28: thinking time and memory aren't the cause; test Versus's teams in the arena (session)
- Evidence: 2 s a move 46.7% ± 3.5 over 600 games, not clearly below 49.2%; the four equal-time arms pooled after the fact 47.7% ± 1.6 (3,000 games)
  against Versus's 43.8% ± 2.3; Versus's first games of a set already 298-377 (44.1%).
- What: 1,600 arena games on Versus's 15 teams. No pass mark. Reading, set beforehand: near 44% the gap comes with the teams (find what we play
  badly); near 48% something is lost between the harness and our engine (look for a fault).

## 2026-12-28: another retrained judge is not the first choice for v1.13 (session)
- Why: earlier better judges (three v1.11 candidates, `cand13`) came out even in matches.

## 2026-12-28: the gap to Salamence is looked for on the harness side, not in the teams (session, by the reading set beforehand)
- Evidence: in the simulator on Versus's 15 teams v1.12 scores 48.9% ± 2.3 over 1,600 games, against 43.8% ± 2.3 in Versus's open match (which was at
  2 s with memory and other trust settings, a caveat).
- What: test through the harness with 8, 3 and 1 guesses of the hidden sets, and with the true stat points (800 games an arm).
- Reading, set beforehand: true stats near 48% or more with 8 guesses near 44% means the loss is from guessing; true stats also near 44% means a fault
  in how positions reach the engine. A lead for 1 or 3 guesses is a pick from a screen, to be confirmed at 2 s, open and hidden, by the v1.13 pass rule.

## 2026-12-28: stop the guesses test early and test the back pair (session)
- Stopped at 520 of 800 games an arm, after looking, so it is a diagnosis and not a pass check: `open_w8` 44.4 ± 4.3, `open_w1` 43.8, `open_w3` 44.0,
  `truth_w1` 44.6. Neither the number of guesses nor unknown stat points explains the gap at 0.5 s.
- Flaw found: `truth_w1` showed only stat points, while the simulator's engines also know the other's two back Pokémon.
- What: the same games with stat points and back pair shown; the rest of parts 14-20; the simulator with Salamence's full match settings.
- Reading, fixed beforehand: full near 48-49% means the back pair; full near 44% and simulator near 44% means Salamence's people and habit settings;
  full near 44% and simulator near 49% means a fault between the harness and our engine.

## 2026-12-28: correction on Versus's match settings (session)
- `TYR_TRUST=0.3/0.05/0.5/0.95` is what Versus's open match (`tyranitar23`) used; `0.65/0.05/0.2/0.95` is its hidden one. Corrects the entries and notes
  that gave 0.65 as Versus's setting for both.

## 2026-12-28: team preview is not the main cause; compare choices position by position (session)
- Evidence: showing both engines everything (stat points and back pair) gave 46.0% ± 3.5 over 800 games, between the two readings, so not decisive.
  Over Versus's 4,275 games the positions right after the leads give us 46.6% to 49.1% by Salamence's networks against 43.8 / 42.5 won, so about 4 to
  5 points are lost in the turns after preview.
- What: a scratch tool (`leaks`) plays out each choice of both engines, and of other settings of ours, in the same positions. It leans toward
  Salamence, whose policy does the playing out.
- Rule, set beforehand: a setting is of interest only if ahead on the even games and on the odd ones; then matches at 2 s by the v1.13 pass rule.

## 2026-12-28: hidden information and Salamence's settings don't explain the deficit (session)
- Against Salamence v1.5, 0.5 s, open sheets. Harness: normal 44.2% ± 3.4, their stat points told 46.4 ± 3.5, stat points and back pair 46.0 ± 3.5
  (800 games each). Simulator with Salamence's full match settings: 47.9 ± 2.3 over 1,600 games against 48.9 ± 2.3 without.
- Hidden information is at most a couple of points, unproven. The simulator-harness gap is within the error: no harness fault shown, none ruled out.
- Next: use the turn-by-turn comparison (`leaks1`, reading rule above) to choose the v1.13 candidate.

## 2026-12-29: every new version replaces the previous one on both ladders (owner)
- The owner, about 00:00 UTC, word for word: "you should always be replacing the previous version on ladder every time a new version comes out".
- Read as (session): each new Tyranitar version that passes and is merged by the Integrator replaces the previous one on both ladders right away,
  without waiting for a 250-game round to finish and without a separate yes; versions after v1.14 too. The pass rule is unchanged. Building versions
  after v1.14 has not been separately asked for. Where earlier entries ask for another yes before a new version goes on a ladder, this replaces them.
- The Integrator has been told, and asked to check with the owner before applying it to other engines.

## 2026-12-29: how leaks1 picks the v1.13 candidate; time it on the ladder machine (session)
- If `trust=1.5` is still ahead on both the even and the odd games when leaks1 finishes, it is built as the v1.13 candidate and played against v1.12
  at 2 s a move by the pass rule; otherwise early Mega Evolution turns are looked at. (At 1,916 rows: +0.31 ± 0.31, even +0.22, odd +0.41.)
- Before v1.13 is called ready it is timed on the ladder machine, through the Integrator: per Dragonite's notes that machine has no AMX, so
  Salamence's networks run slower there.

## 2026-12-29: second v1.13 candidate, cand14: search trust 1.5; pass rule fixed before the match (session)
- What: v1.12 with one change, the move search's trust 0.5 -> 1.5 (`src/player.rs`, `choose_worlds` only; preview and replacements unchanged).
- Why: the turn-by-turn comparison: +0.34 ± 0.29 a decision at 2,194 rows (even games +0.25 ± 0.43, odd +0.43 ± 0.40). Best of eight settings
  tried, so likely flattered. It is built only if ahead on both halves when the comparison finishes.
- Rule: 1,600 games against v1.12 at 2 s, half open and half hidden sheets, 100 tournament teams. Part 1 passes at z >= 2.80 (else extended to
  3,200, z >= 1.977) and not behind in either open or hidden; then part 2 (no worse against Salamence and Dragonite on the same games) and part 3
  (tests, safety).

## 2026-12-29: the Integrator confirms ladder replacement, after its checks (Integrator, 00:07 UTC)
- Each new version that passes ours and its checks (tests, timing on the ladder machine without AMX, practice games) replaces the previous one on
  both ladders once merged. It says the owner told the Dragonite and Salamence sessions the same.

## 2026-12-29: leaks1 finished, the gate held, cand14 goes to its match (session)
- 2,800 rows: trust=1.5 +0.29 ± 0.27 a decision against v1.12 (even games +0.18 ± 0.38, odd +0.40 ± 0.38), ahead on both halves, so built and
  matched; rule unchanged. No other setting is shown to differ; Salamence v1.5 itself +0.17 ± 0.38.
- Read: no large general fault in our choices; what there is sits on turns 2-3 (+1.18 ± 0.83, one of many categories, provisional).
- If cand14 fails, the next lead is turns 2-3.

## 2026-12-29: v1.12's third normal-ladder round, and a check on regular opponents (Integrator's figures; session's checks)
- Team A (run5 built-02): 155-95, no fault. Integrator's fit (allows for opponents): -114 ± 96 against v1.10 with the same team (152-99), -105 ± 72
  against v1.12's own Team S round (158-92). Three rounds, none shows v1.12 ahead of v1.9 or v1.10; this one points the other way.
- The session's quick fit on the same games: -37 against v1.10 (no error). Few different opponents (15 and 17), so such fits lean on few accounts.
- No sign that regular opponents learn to beat us since v1.11 always plays the likeliest move (won minus expected, by times met).
- Next round, started by the Integrator: `t-forge-floette-kingambit` with our spreads, 250 games.

## 2026-12-29: cand14 failed; leaks settings are read only at 2 s from now on (session)
- m14, against v1.12 at 2 s: 763-837, 47.7% ± 2.4, z -1.85; open 46.5 ± 3.5, hidden 48.9 ± 3.5; no errors. Dropped, not sent; not extended to 3,200.
- Again a gain measured at 0.5 s that did not hold at 2 s, so from now on the leaks tool's settings are only read at 2 s.

## 2026-12-29: swap test of preview and moves, rule fixed before it starts (session)
- In the simulator, open information, against v1.12 whole, 1,600 games each: (a) Salamence v1.5's team preview with our moves; (b) our preview with
  Salamence v1.5's moves.
- Why: Dragonite's session found Salamence's preview alone worth 561-439 there, while our own look at starting positions pointed at the turns.
- Rule: the half whose swap is clearly above 50% is what v1.13 rebuilds; if both are, the larger one first; if neither, both halves are about level in
  the simulator and the gap has to be looked for in the harness.

## 2026-12-29: why cand14 was not extended (session)
- At 763 of 1,600 it would have needed about 893 of the next 1,600 (55.8%) to reach the bar at 3,200, and it was behind on both open and hidden sheets.

## 2026-12-29: the swap test's second arm changed before it ran (session)
- Arm (b) is Salamence v1.5's moves against ours, both at 2 s, from the same random fours and leads (1,200 games), instead of our preview with their
  moves. Why: the same question with less noise. The reading rule is unchanged.

## 2026-12-29: v1.13 does not rebuild team preview (session, by the rule fixed beforehand)
- swap_pv: Salamence v1.5's preview (8 s, wide network) with our moves at 0.5 s against our own preview (7.5 s) with the same moves, everything known,
  Versus's 15 teams: 49.7% ± 2.4 for the Salamence-preview side over 1,600 games, no errors. Salamence is not clearly ahead at preview.
- Limits: open information only, moves at 0.5 s; a gap under about 2 points can't be excluded.
- Next, by the same rule: if the moves swap (swap_mv) shows Salamence clearly above 50%, v1.13 rebuilds the move search/judge; if not, the gap is
  looked for in the harness and the real match setup.

## 2026-12-29: v1.13 rebuilds how we choose moves (session, by the rule fixed beforehand)
- swap_mv: Salamence v1.5's moves against ours, both 2 s, same random fours, everything known, 1,200 games: Salamence 53.9% ± 2.5 (2234 against 2053 ms
  a turn), no errors. At 0.5 s the same comparison was even (ours 49.2 ± 2.9), so the gap shows only with longer thinking.
- So v1.13 rebuilds the search and/or judge; team preview stays.

## 2026-12-29: swap_oj decides between search and judge; reading fixed beforehand (session)
- Salamence's search and move-choosing network with our judge, against our whole engine, 2 s, the same games as swap_mv (seed 7402), 1,200 games.
- Clearly above 50%: their search/menus (policy) are better than ours; v1.13 rebuilds the search around a learned move-choosing network. Not above 50%
  and clearly below swap_mv on the same games: their judge is what gains; v1.13 rebuilds the judge. In between: undecided, more games before choosing.

## 2026-12-29: v1.13 rebuilds the search, not the judge (session, by the rule fixed beforehand)
- swap_oj: Salamence's search and move-choosing network with our judge against our whole engine, 2 s, 1,200 games: 55.1% ± 2.5; full Salamence on the
  same games minus this is -1.2 ± 3.5. So our judge is fine; v1.13 rebuilds what is looked at and how.
- Mean depth is about the same at 2 s (1.9 against 1.8), so depth isn't the difference; line-picking, move choice and the simulator are left.

## 2026-12-29: how swap3 is read, fixed beforehand (session)
- (a) swap_om: their search with our judge and our move-choosing. Clearly below swap_oj on the same games and about even with us: their learned
  move-choosing is what gains, v1.13 trains our own small move-choosing network. Still clearly above 50%: structure or simulator.
- (b) stray1: our search picking lines their way against v1.12's. Clearly above 50%: line-picking gains and becomes the v1.13 candidate, to be
  confirmed by the normal pass rule on fresh games.

## 2026-12-29: the gap is which moves are considered (session, by the rule fixed beforehand)
- swap_om: Salamence's search with our judge and our move-choosing (3.4 s against 2 s, to equalise looks), 800 games: 49.6% ± 3.1 against our whole
  engine; swap_oj on the same games had 55.9%, difference 6.2 ± 4.3. Their simulator and the rest of their search give nothing measurable.
- stray1 (our search with their line-picking) was stopped at 29 of 800 games to free the machine, since swap_om already says the structure isn't the
  gap. No result; nothing tried and failed.

## 2026-12-29: v1.13 = our own move-choosing network (session)
- A network of our own picks the actions the search considers (`see` below the root, `first` at it; 0 = v1.12's way), warm-started from the value
  network. First teacher: Salamence v1.5's published policy (1.09 million positions with 5-25% random moves); later our own searches can teach it.
- Order: train p1, check speed, screen see=6 and see=6 + first=24 against v1.12 at 2 s (same random fours, 800 games each), then the normal pass rule
  on fresh games.

## 2026-12-29: how the screens of the network p1 are read, fixed beforehand (session)
- pol_b (see=6, first=24) and pol_a (see=6) against v1.12's search, 2 s, same random fours, everything known, 800 games each, seed 7411.
- The better one goes on if clearly above 50%, then the normal pass rule on fresh games in Showdown. If neither is above 50%, first improve the network
  (bigger, or taught by searches), not the settings.

## 2026-12-29: first screen of the move network in; the pass rule's seeds (session)
- pol_b (see=6, first=24) against v1.12's search: 53.5% ± 3.1 over 800 games. A screen, not the pass rule: no strength claim.
- The better of pol_b and pol_a (compared on the same games) goes on to the full pass rule on fresh Showdown games, seeds from 135000.

## 2026-12-29: the move network is in the repository, switched off (session)
- `c9c32516a`: the code, `data/moves.net` (= p1), the trainer and `tools/salamence.patch`. v1.12's way is unchanged unless `see` / `first` are set; the
  network is loaded only through `TYR_POLICY` for now. Reason not given.
- The release candidate (network embedded, see=6, first=24; first may change after pol_a) is built apart and is not yet tested.

## 2026-12-29: cand15 frozen, by the screen rule fixed beforehand (session)
- Screens against v1.12, 800 games on the same games: pol_b (see=6, first=24) 53.5% ± 3.1, pol_a (see=6) 51.1% ± 3.2, difference 2.4 ± 4.3. pol_b
  goes on: `S/cand15`, `moves.net` embedded, see=6, first=24, plain release build.
- Pass rule: 1,600 fresh Showdown games against v1.12 at 2 s (seeds 135000 / 136000); z >= 2.80 passes, else 3,200 with z >= 1.977; not behind in open
  or hidden. Then no worse than v1.12 against Salamence and Dragonite on the same games, the safety run, and no-AMX timing through the Integrator.

## 2026-12-29: cand15 met part 1 of the pass rule; next checks (session, by the rule fixed beforehand)
- 23:52 UTC: 865-735 (54.1% ± 2.4, z 3.25, rule 2.80) against v1.12 over 1,600 fresh games at 2 s; open 53.1 ± 3.5, hidden 55.0 ± 3.4. One logged
  choice error, a Protect refused under an opponent's Imprison: harmless, earlier versions had it.
- Next: no worse within the error against Salamence v1.0 and Dragonite v1.7 on the same games as v1.12; then the v1.13.0 release build on the branch,
  unit tests, safety run, no-AMX timing through the Integrator, and hand over.

## 2026-12-30: cand15 met part 2 of the pass rule; v1.13.0 code is on the branch, not released (session)
- Same games as v1.12, no errors: Salamence v1.0 open 480, 44.2 -> 55.4% (+11.2 ± 5.8); hidden 480, 47.1 -> 55.8% (+8.8 ± 5.6); both +10.0 ± 4.0.
  Dragonite v1.7 hidden 1,000, 61.4 -> 63.7% (+2.3 ± 3.8).
- The branch carries v1.13.0 (`moves.net` embedded, see=6, first=24; `c0820cbce`), `origin/main` merged in (`24b036164`); the docs say not released.
- Still to do before hand-over: unit tests and the 420-game safety run on the final build `S/te41`; then PLAYER.md and README, hand over to the
  Integrator with a request for no-AMX timing, tell Versus; then v1.14.

## 2026-12-30: v1.13.0 is final and handed over (session, by the rule fixed beforehand)
- `b259b8a74`, sent to the Integrator (merge, timing on the ladder machine, replace v1.12 on both ladders) and to Versus about 01:45 UTC.
- All parts of the pass rule met: unit tests ok; safety run 420 games, no errors, slowest move 2,040 ms, preview 7,746 ms, 143 restarts.
- The frozen engine `S/te41` is the baseline from now on (`te40` = v1.12.0). Open: the Integrator's no-AMX timing, merge, ladder.

## 2026-12-30: first idea for v1.14, a stronger move network (session; being planned)
- Bigger and/or taught by deeper searches rather than Salamence's bare policy. Why: move choice was the whole gap. Pass rule as for v1.13, but against
  v1.13.0.

## 2026-12-30: v1.13 on both ladders (Integrator)
- Merged (`main` `8c0ebfd11`), on both ladders since 02:18 / 02:19 UTC with v1.12's settings, replacing it. Ladder machine: moves median 2.01 s, max
  2.02; previews max 7.65; playouts a move 69,279 against v1.12's 114,950, nodes 2,188 against 822. v1.12's fifth round stopped at 87-34.

## 2026-12-30: v1.14 is move choice again, taught by our own searches (session)
- Teach `moves.net` from our own searches (`Search::lesson`, `src/bin/moves.rs`) instead of Salamence v1.5's bare policy.
- Why: move choice was the whole gap, and in choices of 20 or more joint actions v1.13's network's 1/3/6/8/24 likeliest hold only 0.19/0.42/0.60/0.67/0.91
  of the mix of our own search (800 nodes).
- The lesson length is chosen after measuring how short searches agree with 6,000 nodes. Pass rule: as v1.13's, against v1.13 (`S/te41`).

## 2026-12-30: lessons of 400 nodes for v1.14 (session)
- Share of a 6,000-node search's mix held by the likeliest 1/3/6/8 actions (choices of >= 20): v1.13's network 0.20/0.41/0.58/0.66; an independent
  search of 200 nodes 0.35/0.60/0.75/0.81; 400 0.37/0.63/0.78/0.83; 800 0.39/0.66/0.80/0.85; 3,000 0.43/0.70/0.84/0.88.
- Decision: lessons of 400 nodes. Why: more positions beat longer searches (about 90,000 an hour).
- Plan: 6 batches of 11,000 games; after batch 1 train from `data/moves.net` and go on while it improves; screen against v1.13 at 2 s, and only clearly
  above 50% goes on to the full pass rule.

## 2026-12-30: lessons alone don't close the move-choice gap; try a one-turn look (session)
- Batch 1 (81,205 positions): fine-tuning `moves.net` moved the held-out share its six likeliest hold from 61.5% to 62.4% (loss 3.08 -> 2.74, nearly all
  calibration); a bigger network (P=256, E=32, two more layers, judge's trunk) reached 60.7%. Training loss is about held-out loss in both, so neither
  more lessons nor a wider head of this kind closes the gap to an independent 400-node search (0.78 against 0.58, choices of 20 or more).
- So the lesson run was stopped after batch 1. Reading: what is missing is a look at what each action leads to.
- Next: measure a network shortlist plus a one-turn look with `brief.net` or `judge.net`; if it holds clearly more, put it into `Search::grow` below the
  root and screen against v1.13 at 2 s. This replaces the plan of six batches.

## 2026-12-30: one-turn look dropped (session)
- On the network's shortlist the best six then held 0.61-0.65 of a 1,500-node search's mix (best 0.647: judge.net, 24 wide, 4 foes, weight 0.04),
  against 0.589 for the network's six and 0.668 for simply its eight. Dropped; no matches played.

## 2026-12-30: try late widening, judged first by a regret tool that must earn trust (session)
- Late widening (`Limits::start` / `back`, off by default): a new position starts with `start` actions a side and gets the rest of its `see` on the
  second visit. Why: each new position costs see x see judge evaluations and most are visited once.
- `src/bin/regret.rs` is trusted only if it ranks v1.13 (see=6, first=24) best, see=6:first=0 between and v1.12's way worst, as the matches did.
- A setting clearly better than v1.13's there goes to an 800-game simulator screen at 2 s; the tool alone decides nothing.

## 2026-12-30: regret run r1, and a second run with a reference free of the network (session)
- r1 (303 positions; difference to v1.13's see=6 in points given away by the mix, lower is better): v1.12's way +0.42 ± 0.30 (the tool agrees with the
  matches there); see=6:first=0 -0.16 ± 0.28; see=6:start=3 +0.08 ± 0.25; start=2 +0.04 ± 0.20; see=8:start=3 -0.31 ± 0.20; see=4 +0.19 ± 0.22; see=8
  -0.40 ± 0.19. Late widening at 6 gives more nodes (4,694 -> 7,573) but no better choices.
- Caveat: the reference used ten of the network's actions, which may favour wide menus. So r2: new positions, a 20 s reference choosing 12 actions
  without the network. The best arm, if better in both, plays 800 simulator games against v1.13 at 2 s.

## 2026-12-30: the regret tool fails its check (session)
- r2 (303 new positions, 20 s reference choosing 12 actions without the network): v1.12's way -0.71 ± 0.30 against v1.13's see=6, i.e. better, against
  what 1,600 games say. A reference favours whichever arm chooses actions as it does. Don't use the tool to compare kinds of menu, nor alone for anything.
- Others against see=6: see=8 -0.22 ± 0.20, 8:start=4 -0.14 ± 0.19, 10 -0.21 ± 0.20, 10:start=4 -0.06 ± 0.23, 12:start=4 -0.23 ± 0.24, 8:widen=1
  -0.29 ± 0.20, 8:trust=1 -0.25 ± 0.20.

## 2026-12-30: match see=8 against see=6, rule fixed beforehand (session)
- `see=8:first=24` against v1.13's `see=6:first=24`, 800 simulator games, everything known, 2 s, seed 7511. Why: both references agree see=8 beats
  see=6 (-0.40 and -0.22).
- Clearly above 50%, by more than the error: on to the full pass rule against v1.13; otherwise not.

## 2026-12-30: six moves stay; see=8 is not a v1.14 candidate (session, by the rule fixed beforehand)
- `see=8:first=24` against v1.13's `see=6:first=24`, 2 s, simulator, everything known, seed 7511: 50.2% ± 3.2 over 800 games. Not clearly above 50%.

## 2026-12-30: measure what twice the thinking is worth; rule fixed beforehand (session)
- v1.13's settings at 4 s a move against 2 s, 800 games, seed 7611. Not a candidate.
- If 4 s is ahead by more than the error: making the engine faster is the next v1.14 work, first measuring where the time goes. If not: speed isn't
  worth it, look for gains elsewhere (judge, hidden information, predictors).

## 2026-12-30: twice the thinking is inside the error; speeding up is not next (session, by the rule fixed beforehand)
- 4 s against 2 s a move, v1.13's settings, seed 7611: 51.9% ± 3.3 over 800 games.

## 2026-12-30: v1.14 turns to hidden information (owner)
- The owner, before the result: "start on making the engine faster if 4 s wins"; "if 4 s comes out even, start on the hidden-information side".
  It came out inside the error, so hidden information is the v1.14 work.

## 2026-12-30: measure what hidden information costs, rule fixed beforehand (session)
- v1.13 told the truth (sb: true sets and true four; s: true sets; b: true four) against normal v1.13, hidden sheets, Showdown, 2 s, 480 games an arm,
  seeds 140001-140012, with a private copy of the harness (`or=FLAGS`): measuring only, never shipped.
- A ceiling, not a candidate. If sb is below about 55%, better guessing can't bring much and the owner is told; otherwise work on the part (sets or
  back pair) worth more, then split sets into items, moves and points.
- Checked: none of the 100 test teams is an exact six-species copy of a team in `S/book.json`.

## 2026-12-30: Versus's v1.13 results (Versus, 11:47 UTC; `829e27a6f`)
- Hidden: Dragonite v1.15 1,309-941 (58.2% ± 2.1; v1.12 54.4, +3.8 ± 3.0); Salamence v1.6 1,076-1,174 (47.8% ± 2.1); Metagross v0.3 1,365-885
  (60.7% ± 2.1). Open: Dragonite v1.14.1 998-1,027 (49.3% ± 2.0; v1.12 46.2, +3.1 ± 2.9); Salamence v1.6 988-1,037 (48.8% ± 2.3); Metagross v0.3
  1,124-901 (55.5% ± 2.1). Elo 1928 ± 24 (v1.12 1899 ± 22).
- The Salamence comparison with v1.12 is across versions (v1.12 met v1.5), so it is not a measured gain.

## 2026-12-30: hidden sets, not the back pair, are the work (session, by the rule fixed beforehand)
- v1.13 told the truth against normal v1.13, 480 games an arm: sets and four 60.2% ± 4.4, sets only 58.1 ± 4.4, four only 52.3 ± 4.5.
- The guesses are overconfident by construction: only the 8 likeliest whole sets are passed, rescaled to 100%, and the first of the 8 worlds is always
  the likeliest set. The prior's own settings are already near best.

## 2026-12-30: the fix and its first test, rule fixed beforehand (session)
- A fair sample from the whole belief (`sets=64`, unlisted spreads counted 0.1; private harness copy only) and `TYR_EVEN=1` (the 8 worlds share sets out
  evenly; `804102837`, off by default).
- 800 hidden games at 2 s against v1.13, seeds 145001-145020: 52% or more goes on to the full pass test, else not. `engine/harness` is not our folder:
  if it passes, the change is asked of the Engine session or done inside our binary.

## 2026-12-30: the fairer guesses are dropped (session, by the rule fixed beforehand)
- `TYR_EVEN=1` with `sets=64` and `G_BG=0.1` against v1.13, hidden, 2 s, 800 games: 50.5% ± 3.5, 1 logged error; 52% was needed. `TYR_EVEN` stays in the
  code, off. No request to the Engine session for `sets=`.

## 2026-12-30: measure which part of a set matters; reading rule fixed beforehand (session)
- v1.13 told only the true items, only the true moves, or only the true natures and stat points; 480 games each, seeds 140001-140012, compared game for
  game with the all-sets arm (58.1% ± 4.4).
- The part with the largest gain is predicted better next; if none stands out by more than the error, say so and choose by what can still be learned
  about it.

## 2026-12-30: stat points next, not items or moves (session, by the rule fixed beforehand)
- One true part against v1.13, hidden, 480 games each: items 50.2% ± 4.5, moves 53.3 ± 4.5, nature and stat points 53.3 ± 4.5 (whole set 58.1 ± 4.4).
  No part stands out by more than the error.
- So chosen by what can still be learned: move guesses are already near what the team book allows; stat points are not inferred at all in open-sheet
  games.

## 2026-12-30: what stat points are worth with open sheets; rule fixed beforehand (session)
- v1.13 told their true stat points against v1.13, open sheets, 800 games, 2 s, seeds 146001-146020.
- 53% or more: build stat-point inference from the battle (damage, speed order) for open-sheet games. Below: stop work on hidden sets, move to another
  part of the engine, and tell the owner.

## 2026-12-30: work on hidden sets for v1.14 stops; no stat-point inference (session, by the rule fixed beforehand)
- v1.13 told their true stat points, open sheets, against v1.13, 800 games at 2 s: 52.5% ± 3.5, no errors; 53% was needed.
- Why: even perfect knowledge of one part is worth little (estimate 2.5 points, 95% up to about 6), and real inference would get only a share of it.
- Next: choose another part of the engine; by the rule, the owner is told.

## 2026-12-30: v1.14's next step is a check of the ladder predictors; rule fixed beforehand (session, not the owner)
- Why: hidden sets are stopped; knowing the opponent's action was worth +7 to +8.5 points a turn on ladder turns; 5,139 ladder games have been played
  since the v1.12 networks were fitted.
- Learn also from games 24315-27930 (Dec 27 19:21 to Dec 29), hold out games 27931 on (Dec 30, 1,523) from old and new fits.
- A refit is worth making a candidate only if on the held-out games it lowers the surprise of moves or of picks by more than the error; then `replies`
  on real turns, then the usual pass rule, including the 800 ladder-setup games against v1.13. Caution: cand13's refits gained on replayed turns and not
  in games.

## 2026-12-30: the refit of the ladder predictors met its first rule (session)
- On 957 of the Dec 30 games, learned only from earlier ones: picks surprise 3.84 -> 3.05 (first guess 11.1 -> 32.1%); moves 2.189 -> 2.13 ± 0.035
  (34.6 -> 35.8%). The predictors go stale within three days.
- `tools/ladder_decisions.js` skipped 1,229 of the 5,139 new games for not knowing one team file; fixed (`820e81097`), and the fits are redone on all.
- Next: `replies` and `brought` on the Dec 30 games, current against refitted (neither saw those games); then a candidate with networks refitted on all
  games, and the usual pass rule against v1.13.

## 2026-12-30: m4 and p2 go on to the real-turn check; rule fixed beforehand (session)
- On all 1,523 Dec 30 games (11,903 decisions): moves ladder.net 2.172 -> m4 2.0685 ± 0.027 (first guess 35.4 -> 37.1%); picks ladder.picks 3.982 -> p2
  2.977 (8.0 -> 26.6%). m4 is m2's recipe plus older games and beats m2 (2.082), so it replaced m2 before any result of the check. Older games didn't
  help the picks (p4 3.011); only recent games were worse (m3 2.121, p3 3.354).
- The refit becomes the v1.14 candidate if it gains at preview or on turns by more than the error with no judge clearly against it. Then the shipped
  networks are refitted with the Dec 30 games too, same recipe, and the usual pass rule follows; by the ladder-turns route also not behind v1.13 in 800
  ladder-setup games.

## 2026-12-30: the refit is the v1.14 candidate, cand17 (session, by the rule fixed beforehand)
- Previews, 1,523 Dec 30 games: refitted over current picks +1.09 points a game (95% +0.70 to +1.48). Turns, 9,208: m4 over ladder.net +0.13 (own
  judge), +0.09 (first engine's), +0.08 (played out) points a turn, none outside the error. A gain at preview, no judge clearly against.
- cand17 is v1.13's code with four refitted predictors, fitted on everything including Dec 30.
- Still to do: 800 ladder-setup games against v1.13 (not behind, no margin, as for cand13), 960 Salamence and 1,000 Dragonite games on v1.13's games,
  unit tests, safety run.

## 2026-12-30: open point for the owner: do previews count for the ladder route? (session)
- The pass rule's ladder route asks for gains on real ladder turns by more than the error; cand17's proven gain is at previews. All other tests run
  meanwhile; it is not sent on the preview gain unless the owner says previews count.

## 2026-12-30: previews count for cand17, if all other tests pass (owner, about 21:40 UTC)
- Answering the open point above, the owner said: "yeah keep cooking". Read by the session as: if cand17 passes all other tests, the team-preview gain
  counts as passing; then v1.14 goes to the Integrator and replaces v1.13 on both ladders.

## 2026-12-30: v1.13's first normal-ladder round (Integrator)
- Team S, 250 games, done 21:32: 148-102, mean opponent 1957, performance 2025, peak 2159, no crashes. Rating difference -22 ± 90 to v1.12 with the
  same team (159-92), -68 ± 95 to v1.9 (176-75), -123 ± 81 to Dragonite v1.14.1's unfinished Team S round on its own spreads (93-34). No ladder gain
  shown; the rounds were at different times. Round 2 (Floette + Garchomp-Z) has started.

## 2026-12-30: order and rules of cand17's remaining tests (session)
- 800 ladder-setup games against v1.13 (400 open, 400 hidden): not behind, no margin. Then 960 Salamence v1.0 and 1,000 Dragonite v1.7 games on v1.13's
  games: no worse within the error. Then the v1.14.0 build, unit tests, safety run, docs, Integrator and Versus.

## 2026-12-30: best-of-three refit checked; ladder.net refitted alone (session)
- On the newest 1,867 best-of-three games: moves open.net 2.131 -> 1.988 ± 0.022 (first guess 35.3 -> 39.0%); picks open.picks 3.756 -> 2.496 (19.3 ->
  38.6%). open.net, open.picks and ladder.picks are then fitted on everything.
- ladder.net's fit was killed for lack of memory (two fits at once need over 15 GB), so it is refitted alone (`ship2.sh`): run `knows.py` alone.

## 2026-12-30: cand17's networks are on the branch before it has passed (session)
- `376dcc5e9` ("v1.14 candidate, not released") puts the four refitted predictors in `tyranitar/data/`; v1.13.0 is `b259b8a74`. Reason not given.

## 2026-12-30: cand17 fails one condition; not sent; put to the owner (session, by the rule fixed beforehand)
- 23:38 UTC: against v1.13 over 800 ladder-setup games 391-409, 48.9% ± 3.5 (open 48.8 ± 4.9, hidden 49.0 ± 4.9, no errors). The rule was at least 50%,
  no margin. Within the error, so it doesn't show the candidate weaker either. No extra games to try to turn it.
- Not sent to the Integrator; v1.13 stays on both ladders. The owner's "previews count" (as the session read it) was on condition that all other tests
  pass, so it doesn't apply.
- Whether to send it anyway is being put to the owner; until then it is not released. The refitted files (`376dcc5e9`) stay; if the owner says no,
  restore v1.13's four from `b259b8a74`. The Salamence and Dragonite games still run and inform the decision; passing them doesn't overturn the failed
  condition.

## 2026-12-31: cand17 meets condition 2, condition 1 stays failed; waits for the owner (session)
- 01:15 UTC, v1.13's games: Salamence v1.0 open -0.6 ± 5.6, hidden -0.8 ± 5.7, both -0.7 ± 4.0; Dragonite v1.7 hidden -0.9 ± 3.7 (1 logged error). No
  worse within the error. With the 48.9% own match all lean about a point down, so a small loss against engines can't be ruled out.
- Not sent. On an explicit yes: version 1.14.0, docs, merge `origin/main`, build, unit tests, 420-game safety run, then the Integrator. On no: restore
  v1.13's four predictor files from `b259b8a74`.

## 2026-12-31: send v1.14 if the final build passes, as an exception to condition 1 (owner, about 03:25 UTC; as relayed by the session)
- Told plainly that it scored 48.9% ± 3.5 against v1.13, the owner answered: "yes, send v1.14 if the final build passes". This is an exception, not a
  pass. It settles the open question above; the restore of v1.13's files is not needed unless the build fails and the owner says so.
- Final build rule: all unit tests pass; 420-game safety run with no errors or illegal moves and no overlong decisions. Then the Integrator (merge,
  no-AMX timing and its checks, replace v1.13 on both ladders, same settings) and Versus; on a failure it is not sent and the owner is told.
- The 1 logged error in cand17's Dragonite games was Dragonite v1.7's own illegal move under Imprison, not ours.

## 2026-12-31: v1.14.0 passed its final build and was sent (session, under the owner's exception)
- 03:41 UTC: all unit tests in both suites; 420 safety games, 0 errors, slowest move 2,030 ms, slowest preview 7,680 ms, 144 resets. Final commit
  `fa6ba893b`; frozen engine `S/te42` (v1.13: `S/te41`).
- Sent to the Integrator (merge, no-AMX timing, its checks, replace v1.13 on both ladders, same settings) and to Versus. Not merged or live yet.

## 2026-12-31: v1.14.0 is live on both ladders (Integrator's report)
- `fa6ba893b` merged (`main` `7d2fe15bf`); best of three since 04:07, normal ladder since 04:08 UTC, same settings and memory files, replacing v1.13.
  Checks without AMX passed: tests, hashes, practice 15-0 closed and 2-0 open, slowest preview 7.66 s and move 2.04 s, no fallback, timeout or crash.
- The Integrator suggests sending a predictor refit only when a 250-game round is near its end, since each switch cuts a round short. A suggestion; no
  schedule decided. v1.15 is not started or authorised; the owner is being asked.

## 2026-12-31: v1.14 is level with v1.13 against engines (Versus, 13:57 UTC)
- Six matches, no faults, v1.13 in brackets. Hidden: Salamence v1.6 48.0 (47.8), Dragonite v1.15 55.6 (58.2), Metagross v0.4 59.6 (56.8). Open:
  Dragonite v1.14.1 49.5 (49.3), Salamence v1.6 48.2 (48.8), Metagross v0.3 54.1 (55.5). Each difference ± 2.6 to 2.9, mean -0.2.
- Elo v1.14 1909 ± 23, v1.13 1910 ± 22. The feared one-point loss against engines did not show up.

## 2026-12-31: v1.14's first normal-ladder round (Integrator, 15:42 UTC)
- Team S, 250 games: 145-105, mean opponent 2090, performance 2151 ± 45, peak 2309, no fault. Same team: v1.13 149-102 (1956, 2026 ± 45), v1.12
  159-92 (1953, 2061 ± 47), v1.9 176-75 (1914, 2069 ± 48).
- `ladder_fit.py`, which estimates opponents' strength too: v1.14 minus v1.13 +24 ± 70, minus v1.12 +10 ± 87. A ladder gain is suggested by
  Showdown's ratings but not shown by the fit. Round 2 (Floette + Garchomp-Z) has started.

## 2026-12-31: v1.14 against Dragonite v1.16, hidden sheets (Versus, 16:53 UTC)
- 1,098-1,152, 48.8% ± 2.1 over 2,250 games, no faults (55.6% against Dragonite v1.15). Versus says v1.16 leaves every choice to Salamence v1.7's
  program, so in effect this measures us against Salamence v1.7. `versus/results/tyranitar38`. v1.15 still waits for the owner.

## 2026-12-31: the preview refit's gain is mostly against opponents met before
- Prompted by the Integrator's note that 91-100% of our normal-ladder games on sampled days are against bot-rank accounts, few a day. Dec 30 preview
  replay (1,523 games, 19 opponents, five most-met 1,186) split by opponent; in PLAYER.md under v1.14. Points a game, v1.14 over v1.13 / over no
  prediction: 17 met before (977 games) +1.47 (+0.92 to +2.03) / +4.89 (+4.22 to +5.55); 2 new (546) +0.35 (-0.19 to +0.90) / -0.12 (-0.92 to +0.68).
- Reading: the predictors mainly learn specific accounts. Ranges treat games as separate, so are too narrow; two new opponents are weak evidence.
- For v1.15 (an idea; not started, owner not yet answered): learn a new opponent quickly (daily refits and/or stronger learning from earlier games
  against the same account). Decided for future refit tests: always report known and new opponents separately. The other proposed goal is beating
  Salamence v1.7.

## 2026-12-31: v1.15 started: beat Salamence v1.7 (owner, about 18:00 UTC)
- The owner: "yes, start on v1.15 with beating Salamence v1.7". Faster learning of new ladder opponents is a side goal. Sending it to the Integrator
  and laddering follow the standing rules.
- Salamence v1.7 is `a8775b4bb`: v1.6 with Garchomp's `r8` as battle network (`salamence/nets/v17-battle.bin`, `dcc70495`; 51.5% ± 0.65 over v1.6's
  network in their simulator).
- Method, in `S/w18`: first the log loss of our judge against Salamence's networks on new real positions; then swap matches at 2 s (same random fours,
  everything known, `S/w14/vteams.txt`, seed 7501, 800 games each on the same games): (a) Salamence with `r8` against v1.14's moves; (b) the same with
  our judge in their search (`other=1`).
- Reading fixed beforehand: (a) clearly above 50% = the gap is in the turns; then (b) about as good as (a) means their move-choosing/search gains, (b)
  clearly lower means their judge does. (a) not above 50%: the gap is at preview, hidden information or the harness, not the turns.

## 2026-12-31: v1.15's pass rule, and the judge comparison (about 18:06 UTC)
- Pass rule: as v1.13's, with v1.14 (`S/te42`) as the version to beat: z >= 2.80 over 1,600 games at 2 s, or z >= 1.977 over 3,200; no worse against
  Salamence v1.0 and Dragonite v1.7 on the same games; unit tests and the 420-game safety run. The ladder route (ladder evidence plus at least 50% in
  800 ladder-setup games) also stays.
- Judge comparison (`versus_net`), log loss minus ours, negative = better. Best of one, 37,053 positions of 4,475 newest ladder games (ours 0.4356):
  `v15-battle` -0.0064 ± 0.0039, `v17-battle` -0.0058 ± 0.0040, `v15-preview` -0.0068 ± 0.0040; averaged with ours -0.0090 ± 0.0020 (`v17-battle`),
  -0.0102 ± 0.0021 (`v15-preview`). Best of three, 14,915 positions of 1,787 games (ours 0.4594): -0.0104 ± 0.0078, -0.0143 ± 0.0083, -0.0140 ±
  0.0076 (same order); averages -0.0114 to -0.0137 ± 0.004.
- Reading: all their networks judge measurably better than ours on new games (on Dec 28 best of one was level). Caution: `cand13`'s judge refits with
  lower loss gave nothing in matches. The swap matches (`S/w18/swap.sh`, running since 18:06) are read by the rule already fixed.

## 2026-12-31: swap match (a) does not show the gap is in the turns (ended 20:28 UTC)
- `mv`: Salamence v1.7's network and move choice against v1.14's moves, 800 games at 2 s, seed 7501, same random fours, everything known: 51.5% ± 3.1
  for Salamence's side (2,231 / 2,043 ms a turn). By the rule fixed beforehand this is not clearly above 50%, so it does not show the gap is in the turns.
- Caveat: the range is about 48.4 to 54.6, and Versus's full matches have Salamence v1.6 at only about 52% against us, so the match cannot rule out
  that the whole (small) gap is in the turns either.
- No decision yet on what to build. (b) `oj` (our judge in their search) has run since 20:28; v1.15's direction follows it.

## 2026-12-31: swap match (b), and v1.15's first candidate is a judge and move-network refit (about 22:50 UTC)
- `oj` ended 22:48: Salamence v1.7's search and moves with our judge against v1.14: 48.2% ± 3.1 (800 games, the same as (a)); (a) minus (b) +3.2 ± 4.1.
  Within the error: nothing is proven by the matches.
- Decided: refit the judge, and the move network from the same data. Why: (b) points the same way as the log loss on new real games, where their judges
  are measurably better. A judgement call, not the fixed rule ((a) was not clearly above 50%). Caution: earlier lower-loss judges gave nothing in matches.
- `S/w18/fit.sh`, from about 22:52: 100,000 games by `v17-battle`'s policy (seed 12); `jr.net` from `judge.net` (target 0.35 our judge, the rest 0.9 the
  mean of `v17-battle`, `v15-battle`, `v15-preview` and 0.1 the result); `mr.net` from `moves.net` on `v17-battle`'s policy.
- Reading: `jr.net` goes to a match only if its log loss on the new real ladder positions (`versus_net`) is below `judge.net`'s by more than the error;
  `mr.net` only if it agrees clearly better with `v17-battle`'s choices on held-out positions. Then 800-game screens at 2 s against v1.14 (same fours)
  before the full pass rule.

## 2026-12-31: v1.14's results after v1.15 started (Versus and Integrator)
- Dragonite v1.16: open 923-1,102 (45.6% ± 1.9), sets 305-370; closed 1,098-1,152 (48.8 ± 2.1).
- Ladder round 2 (Floette + Garchomp-Z): 139-112, opponents 2018, performance 2059 ± 46, peak 2163, 12 opponents; `ladder_fit` -14 ± 82 vs v1.13,
  -147 ± 91 vs v1.12 (counts games, not opponents; new AMX machine from 19:56, about twice the searches).

## 2026-12-31: judge refit on real positions (js.net), and the screens' reading (about 23:19 UTC)
- `mr.net` (`moves.net` refitted on 814,000 positions of `v17-battle`'s quick games): 25,188 held out, same first choice 54.5 -> 58.2%, six likeliest
  75.3 -> 76.9%. Met its reading; goes to a match.
- `jr.net` (quick games only), log loss against ours: newest best of one -0.0023 ± 0.0016, `b4` -0.0025 ± 0.0040, larger best of three
  +0.0008 ± 0.0020. Dropped for `js.net`.
- `js.net`: from `jr.net` on real recorded positions plus engine-match and quick ones, target 0.85 the mean judgement of ours and the three Salamence
  networks, 0.15 the result, test games left out by id. Newest best of one -0.0081 ± 0.0021, `b4` -0.0172 ± 0.0065, `gax` -0.0064 ± 0.0052, `c0`
  -0.0066 ± 0.0036, `c1` +0.0012 ± 0.0032 (sets overlap). Lesson: teach the judge on real positions, not quick games.
- Correction to the two entries above that say all their networks judge measurably better: `v17-battle` alone is level with ours on two wider sets
  (-0.0015 ± 0.0047 on 3,615 best-of-one games, +0.0002 ± 0.0042 on 5,334 best-of-three); what holds on every set is the average of the two
  (-0.0055 to -0.0137).
- Screens (`S/w18/screen.sh`, seed 7601, 800 games each on the same games, 2 s): `jm` = `js.net` + `mr.net` against v1.14, then `m` = `mr.net` alone.
- Reading, fixed now: the better arm goes on to the full v1.15 pass rule if clearly above 50%. If neither is clearly above but the better is over 50%,
  800 more games for that arm on a new seed and read the total. Otherwise neither goes on. Caution: earlier lower-loss judges gave nothing in matches.

## 2027-01-01: v1.14 against Salamence v1.7 (Versus, final)
- Hidden 1,021-1,229 (45.4% ± 2.0, 2,250 games; against v1.6: 48.0), open 944-1,081 (46.6% ± 2.2, 2,025 games; v1.6: 48.2), sets 299-376. No faults,
  without AMX, Elo 1911 ± 22. `versus/results/tyranitar40`, `41`. Versus says the hidden drop from v1.6 is within chance.
- Meaning: v1.15 needs roughly 4 points to draw level. If the new networks win but v1.15 still trails, preview or hidden information is a possible next
  place to look (not shown). The screens' reading rule is unchanged.

## 2027-01-01: both screens failed; js.net and mr.net dropped
- Against v1.14, 800 games each on the same games at 2 s: `js.net` + `mr.net` 48.6% ± 3.1, `mr.net` alone 48.2% ± 3.1, difference +0.4 ± 4.0. By the
  rule fixed beforehand neither goes on. Both networks dropped; v1.14 stays on both ladders. Lesson: lower log loss again did not win games.

## 2027-01-01: look for where the Salamence v1.7 games are lost (about 04:05 UTC)
- Hint from `tyranitar40` (open), `41` (hidden): the middle of both engines' own win chances at turn 1, before any move, already gives Salamence 54.2%
  hidden / 52.3% open, against 54.6 / 53.4 won, and barely drifts afterwards. Points at team preview; not proof, as both engines are optimistic.
- Test: `S/w19/pre.sh` replays the recorded fours and leads of all 4,275 games with the same player on both sides, everything known, 100 ms a move, once
  with our player and once with Salamence's.
- Reading: teams are played both ways round, so equal previews give 50%. Both players clearly above 50% for Salamence's picks, near the match's own
  share: preview is the main loss and v1.15 works on preview. Near 50%: it is the turns or hidden information.

## 2027-01-01: preview is not the main loss against Salamence v1.7 (replay ended 05:23 UTC)
- Share won by Salamence's recorded picks, same player on both sides (our player / theirs): closed 53.0 / 50.7 ± 2.1, together 51.9 ± 1.5 (match 54.6);
  open 50.0 / 50.0 ± 2.2 (match 53.4). About 2 of 4.6 points with closed sheets, none visible with open ones. The match beyond the picks, 2.8 ± 2.4
  closed and 3.4 ± 2.5 open, is lost after preview (turns, or what each remembers or guesses). The turn-1 win-chance hint was misleading. Caveat: 100 ms
  games with everything known. So v1.15 does not work on preview first.

## 2027-01-01: try an average of the two engines' mixes (about 05:25 UTC)
- `S/w19/blend.sh`, seed 7701, 800 games each, same random fours, everything known: both engines think 1 s and the average of their mixes is played,
  against v1.14 at 2 s (`bt`), then against Salamence v1.7 at 2 s (`bs`). Why: in quick trials they chose differently in 57% of 489 turns (50 ms)
  though about equally strong, so an average may drop each one's errors.
- Reading of `bt`, as for the screens: clearly above 50% = on to the full pass rule; above 50% but not clearly = 800 more games on a new seed, read the
  total; else dropped. It would put Salamence's program inside Tyranitar (as Dragonite v1.16 does): tell the owner before shipping that.

## 2027-01-01: the combined player gets 800 more games (bt ended 07:49 UTC)
- `bt`: 1 s + 1 s with the mixes averaged, against v1.14 at 2 s: 51.7% ± 3.0 over 800 games (seed 7701; 2,141 ms a turn against 2,053).
- Above half but not clearly, so by the fixed rule: 800 more games on a new seed (7702, `S/w19/blend2.sh`, after `bs`), then read the total of 1,600.

## 2027-01-01: v1.14's ladder round 3 (Integrator)
- Team A, original spreads: 133-117, opponents 2057, performance 2084 ± 46, peak 2266, 12 opponents (top four 80% of games), no faults. v1.12 with the
  same team: 155-95 against 1858, 1951 ± 46. `ladder_fit`: v1.14 minus v1.12 +66 ± 89, not settled. Also: Dragonite v1.14.1 128-122 (1994 ± 45),
  Metagross v0.4 110-140 (1920 ± 47). Round 4 (Team A-Volcarona, `t-03`) started 06:29.

## 2027-01-01: the combined player goes to the full pass rule; candidate cb18 (about 12:40 UTC)
- `bs`, 1 s + 1 s against Salamence v1.7 at 2 s: 49.6% ± 3.2 (800). `bt2` against v1.14, seed 7702: 53.4% ± 3.1; total of 1,600: 52.56% ± 2.16, clearly
  above half, so by the fixed rule it goes to the full pass rule. Caveat: in those arena games it used 4% more time a turn.
- Built into the ladder program as candidate `S/cb18` (salamence crate and `nets/v17-battle.bin` built in; each half sees the same 8 guesses;
  `TYR_SECOND` = Salamence's share, default 0.5, 0 off). Smoke test clean, no slower than v1.14.
- Running: `S/v11/match.sh cb18 cb18 te42 151000 152000 20`. Part 1 unchanged: z >= 2.80 at 1,600, else, if still above half, 3,200 and z >= 1.977;
  then no worse against Salamence v1.0 and Dragonite v1.7, tests and the 420-game safety run.
- Open: the owner must agree to Salamence's program inside Tyranitar before it is sent; how to include the crate (path to `salamence/` or an own
  copy) is not decided; `TYR_TURN=0.95` predictions act only on our half, not tested.

## 2027-01-01: candidate match resumed after a container restart (13:22 UTC); source pushed
- The restart about 13:21 stopped `cb18` against `te42` (seeds 151000/152000). Resumed with 320 of 1,600 games kept; expected end about 16:45. The new
  machine has no AMX (the first 320 games had it); both sides of each game share the machine. The score is not read before all games are in.
- The candidate's source is `tyranitar/tools/second.patch` (`79a110d16`).
- The owner has been asked whether v1.15 may go to the Integrator with Salamence's program inside; no answer yet. Not sent without a yes.
- Versus, final: v1.14 against Metagross v0.5, closed: 1,265-985 (56.2% ± 2.3), Elo 1901 ± 21, no AMX; 59.6% against v0.4.

## 2027-01-01: candidate cb18 failed part 1 and is dropped (about 15:36 UTC)
- `S/cb18` against v1.14 at 2 s, complete games: 797.0 of 1,600 = 49.8% ± 2.5, z -0.15; open 48.6% (800), hidden 51.0% (800); 0 faults. Not above half,
  so no 3,200 extension. Dropped, not sent; v1.14 stays on both ladders. The question to the owner about shipping Salamence's program inside is
  withdrawn. `tools/second.patch` stays only as a record.
- The arena total (52.56% ± 2.16, everything known, same random fours) did not carry over; the difference between the two results is within chance.

## 2027-01-01: diagnose whether Salamence's people predictor is its edge (about 15:40 UTC)
- With everything known, same random fours, 2 s, its network search without the predictor got 51.5 ± 3.1 against v1.14 (`S/w18/mv.txt`), near even,
  yet scores 53.4-54.6 at Versus. Candidates for the edge: people predictor/habits, preview (about 1.5 points, closed, within error), hidden
  information. Versus's rounds 1-5 against 6-10 show no growing memory gain.
- `S/w19/who.sh`: the same 800 games (seed 7501) with the predictor and habits on as at Versus. A diagnosis, not a pass test: clearly above 51.5 = work
  on being less predictable or on countering the predictor; about the same = look at hidden information and preview next.

## 2027-01-01: Salamence's people predictor shows no sign of being its edge (ended about 17:50 UTC)
- `S/w19/who.sh`, predictor and habits on, against v1.14, same 800 games as `mv.txt`: 48.5% ± 3.0 for Salamence, against 51.5 ± 3.1 off. Caveats: no
  AMX in this run, `mv.txt` probably had it; no memory of earlier games in this setup.

## 2027-01-01: full games against Salamence v1.7 without memory (running since 17:52 UTC)
- `S/w20/all.sh`: 800 open + 800 hidden Showdown games, seeds 171000/172000, 2 s, previews as at Versus, same harness, Versus's `mem`/`mw`/`own`/`op`/`bk`
  off. A diagnosis, not a pass test.
- Reading: Versus had v1.14 at 45.4 closed / 46.6 open. Again around 45-46: the loss lies in preview or hidden information, analyse these games. About
  even: it lies in what each remembers of earlier games (Salamence also uses `bk`, we don't) or in the teams (100 tournament teams against 15).

## 2027-01-01: the loss to Salamence v1.7 shows at home without memory (ended about 21:00 UTC)
- `S/w20/all.sh`, full games, no memory of earlier games, 100 tournament teams: v1.14 open 379/800 (47.4% ± 3.5), hidden 363/800 (45.4% ± 3.5), together
  742/1,600 = 46.4% ± 2.5, no faults. Same size as at Versus (46.6 open, 45.4 closed), so memory and team choice don't explain it; by the rule the loss
  lies in preview or hidden information.
- This is now a home test for v1.15 candidates against Salamence v1.7: same seeds 171000/172000, v1.14's arm as the baseline.
- Running since about 21:05: `S/w20/pre.sh`, the picks of those games replayed with one player on both sides (100 ms, everything known, twice with each
  engine), to measure how much preview explains (on Versus's games: closed 1.9 ± 1.5 points, open 0.0 ± 1.6).

## 2027-01-01: v1.14's ladder round 4 (Integrator, final)
- Team A-Volcarona: 155-95, opponents 2002, performance 2094 ± 46, peak 2210, 11 opponents. v1.12 with it: 130-120, 1941 ± 46. `ladder_fit`: v1.14
  +15 ± 95 over v1.12, not proven. Round 5 (Mega Floette Goodstuff with Kingambit, our spreads) started about 20:42.

## 2027-01-01: preview explains at most part of the loss to Salamence v1.7 (ended 22:01 UTC)
- `S/w20/pre.sh`: both sides' picks from the 1,600 home games, same player on both sides, everything known, 100 ms, four replays each. Salamence's picks
  win 51.4% ± 2.2 hidden (match 54.6) and 51.1% ± 2.3 open (match 52.6): about 1 point of roughly 3.6, by itself not distinguishable from zero.
  Versus's games gave closed 51.9 ± 1.5, open 50.0 ± 1.6.
- Reading: no single cause found. Ruled out or shown small: Salamence's people predictor, memory of earlier games, choice of teams, preview alone;
  earlier (2026-12-28, v1.12, Salamence v1.5) the number of set guesses and unknown stat points. The rest, roughly 2 points, is within the error.
- Nothing running, no v1.15 candidate. The owner is being asked: (a) train the position judge on its own full games with hidden information, taking a
  network only if it wins matches; (b) recommended: tune teams and spreads for the current ladder. Why (b): retrained judges have repeatedly gained
  nothing in matches, no single cause of the Salamence loss is left to fix, and tuned spreads are this engine's stated purpose. Not decided by the owner.
