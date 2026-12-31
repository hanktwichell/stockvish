# The player

Tyranitar was built to tune spreads; the pilot that plays its tuning games looks one turn ahead. This is a separate player for real
games at full thinking time. Versions: **v1.0** is the one-turn pilot, **v1.1** is 28d4b24f, the player of the
open-team match, **v1.2** is c44e8f9f, which added the ladder network, hidden sets and picks at preview, **v1.3** is f5af5501, which added what people do, and
**v1.4** remembers earlier games with the same player.

The first match (`versus/results`), which v1.0 played, was lost with 33%.

**Correction.** This page used to lead with a 303-147 win (67.3%) over Dragonite v1.4 "at its ladder settings". That wasn't quite
its ladder strength. In the open-team match program Dragonite's own networks reach its moves but not its team preview, which used
the repository's small default evaluation unless two environment variables were set, and they weren't. Every open-team score against
Dragonite below has this flaw, in Tyranitar's favour, by an amount not yet measured. The hidden-team matches in Showdown don't.

**The fair match.** Versus then played v1.1 (28d4b24f) against Dragonite v1.5 with its own networks at preview too: open teams, 2 s a
move, 2,250 games: **1,346-904, 59.8%** (95% range 57.6-62.0). Tyranitar had learned from 7,421 of Dragonite's decisions; Dragonite hasn't
studied it back.

```rust
let mind = Mind::standard();                                              // the networks, once
let mut p = Player::new(&mind, side, full_teams, Duration::from_secs(2), seed);
let four = p.preview();  p.start(&both_fours);
let joint = p.choose(&battle);  p.saw(&battle, &what_they_did);  p.replace(&battle, open_slots);
```

## How it plays

- **Search** (`src/search.rs`). A tree of matrix games. Each new position gets the game between both sides' likely actions, one turn
  ahead with middle rolls; walks down the tree roll real dice, add a position, and solve the games again on the way back.
- **Values** (`src/value.rs`, `data/judge.net`). From v1.9 on a larger network judges the search's positions; what it learned from is [below](#v110-a-judge-taught-by-results), and grew again in [v1.11](#v111-play-the-favourite-and-count-on-predictions-only-where-they-fit). The small one
  (`src/net.rs`, `data/value.net`), trained on self-play, is what the predictions see; its sister `data/brief.net` picked which moves are looked at inside the tree until v1.13, and still does wherever there is no `moves.net`.
- **Moves worth a look** (`src/policy.rs`, `data/moves.net`), from [v1.13](#v113-looking-at-better-moves) on: a network says how likely a strong player is to take each joint action, and the search looks at the 24 likeliest a side
  in the position itself and 6 in every one after it.
- **Predictions** (`src/foresee.rs`), in a turn only on the ladder since [v1.11](#v111-play-the-favourite-and-count-on-predictions-only-where-they-fit). Five small networks give the chance of each action of the other side, from how it does against
  likely, balanced and worst answers, what kind of action it is, and which moves they are. `data/ladder.net` learned what our
  opponents chose in our own ladder games, and `data/open.net` the same for best of three (both a larger kind since [v1.12](#v112-knowing-the-two-ladders)); `data/dragonite.net` learned Dragonite's choices; `data/people.net` learned what people did in public
  replays with open team sheets; `data/salamence.net` learned Salamence's.
- **Who is it?** Before the first move the opponent is one of the ladder's regulars (0.3), Dragonite (0.3), an ordinary player (0.25) or somebody else (0.15). Each action seen moves
  those chances, by how likely each kind was to take it. In the first game of the tree the other side plays the predictions,
  mixed by those chances, with a share of at most 0.95, less the chance of somebody else; otherwise it plays its best answer.
- **What they'll bring** (`src/picks.rs`). At team preview three more networks give the chance of each of the other side's 90 ways to bring four,
  from how the plan does in our own table of the matchup, what each Pokémon can do in it, and what players do with that species and
  item, alone and in pairs. `data/ladder.picks` learned from our opponents and `data/dragonite.picks` from our own bots, both in our ladder
  games; `data/people.picks` learned from the replays. The search counts on them as it does in a turn: the other side brings what is predicted with that share, else its best answer.
- **What it plays.** From v1.11 on always the likeliest action of its mix. Its leads and backs are still drawn.
- **Hidden sets** (`search_worlds`). `ladder/` gets guesses at the full sets from the harness, weighed as the first engine weighs them.
  The search runs in eight of them at once (six at preview). Ours is one mix for all of them, because we can't tell them apart; the
  opponent knows its sets, so it answers in each.

More time doesn't help it: 400 ms a move against 100 ms scored 47.9% ± 3.0 in self-play. The gain over the no-prediction player is
from expecting the right things, not from depth.

## Results with open teams

These are from v1.1, before the ladder network and hidden sets; see the correction at the top.

Every ± is one standard error; the 95% range is about twice as wide.

Dragonite is `search:2000:hp=0.9:p=2400:max:ad:te=5` with the v1.4 networks (but not at preview); 2 s a move each, the 15 teams of the first match with the same
spreads on both sides, `engine/`'s simulator as referee. No action had to be replaced and no rule was read differently.
The games are in `results/`.

| Tyranitar, 2 s a move | Score |
|---|---|
| no prediction | 44.4% ± 3.3 (225 games) |
| prediction, trust fixed at 0.95 | 58.2% ± 2.3 (450) |
| **prediction, trust that adjusts** (what `Player` does) | **67.3% ± 2.4** (450) |

The no-prediction row used the larger network; an earlier 100 games with the small one gave 48% ± 5. The two prediction rows differ by more than fast games say
they should (there, fixed trust was as good), so part of the gap is probably luck; together they are 62.8% ± 1.6.

Fast games, 100 ms a move, Dragonite's search at 60 ms (about 0.14 s a move):

| Opponent | no prediction | adjusting trust | difference, same pairings |
|---|---|---|---|
| Dragonite, ladder settings | 47% | 65% | +17.7 ± 2.5 (675 games) |
| Dragonite without its human model | 57% | 70% | +13.1 ± 2.7 (450) |
| `human`, a model of ladder players | 91% | 96% | +4.4 ± 1.5 (450) |
| `sh`, simple rules | 87% | 94% | +6.7 ± 1.7 (450) |
| this player without prediction | | 53.2% ± 0.9 over 2,800 games at four starting trusts (51-55%) | |

Trust fixed at 0.93 throughout did as well against the first four, so the adjusting is a safeguard that hasn't been needed yet.

## Results with hidden sets

In Showdown itself, through the first engine's harness: neither side sees more than a ladder player would, both guess sets with the
same code, 2 s a move.

| Opponent | Score | 95% range |
|---|---|---|
| Dragonite v1.4, ladder settings, 2.4 s at preview; Tyranitar before the ladder network | 118-82, 59.0% | 52-66% |
| Dragonite v1.5, 8 s at preview for both; Tyranitar with the ladder network, but not yet predicting picks | **226-174, 56.5%** | 52-61% |
| the same, now predicting picks; 7.5 s at preview for Tyranitar (v1.2) | **121-79, 60.5%** | 54-67% |
| the same pairings with v1.3 | 119-81, 59.5% | 53-66% |
| the same pairings with v1.4, without its memory | 125-75, 62.5% | 56-69% |

No decision needed a fallback in any (2,070, 4,017, 1,966, 1,981 and 1,963). The third match had the pairings of the second's first 200 games, of which
the version before had won 108: predicting picks changed the score by +6.5 points ± 8.8 (95%), so a gain against Dragonite isn't shown. v1.3 scored 1 point less than v1.2, ± 9.5. In all but the first both guess sets from the same file of real teams, with our own 15 taken
out, and Dragonite plays without its memory of earlier opponents.

## Is it fit for the ladder?

Hidden teams in Showdown through `engine/harness`, 10 games at once on four cores, with 15 of our teams against others chosen to be awkward
(Ditto, Zoroark, Imprison, Encore, Disable, Trick, Choice items) or our own:

| Games | Opponent | Decisions | Illegal, rejected or fallback |
|---|---|---|---|
| 150 at 2 s | `heuristic`, awkward teams | 1,226 | 0 |
| 30 at 2 s, each answer timed | `heuristic`, our teams | 265 | 0 |
| 200 at 0.5 s | `random`, awkward teams | 1,402 | 0 |
| 60 at 0.5 s, engine restarted 151 times in mid-game | `heuristic`, awkward teams | 458 | 0 |

v1.3 went through the same games and 290 more after the last merge: 5,360 decisions, no illegal move and no fallback. Ten times Showdown refused a move
that a hidden Imprison had sealed; the harness then asks again. Its slowest move took 2.06 s, its slowest preview 7.9 s at `pv=7500`, and its
largest process was 102 MB.

v1.4, with its memory on, went through the four rows again: 3,317 decisions, no illegal move and no fallback; slowest move 2.04 s, slowest preview 7.9 s, largest process 96 MB.
It also fixes a fallback v1.3 could have: when the team file names an item or ability the engine doesn't know, it now plans without that item or ability.

v1.5 went through them too: 3,227 decisions, no illegal move and no fallback; slowest move 2.03 s, slowest preview 7.7 s, largest process 95 MB.

v1.6 with the tuned teams: 3,387 decisions, no illegal move and no fallback; slowest move 2.03 s, slowest preview 7.7 s, largest process 116 MB.

For v1.2: at 2 s the slowest move took 2.05 s. Previews at `pv=8000` took up to 8.3 s, so use `pv=7500` where 8 s is the limit. The largest process
was 56 MB. After a restart it forgets what kind of player it is facing and starts again from `TYR_TRUST`. The transformed Ditto is played as the referee's simulator sees it; Tyranitar's own simulator doesn't
foresee a transformation.

## Predicting the ladder

**These opponents are not people in general.** Showdown matches a registered bot with other bots and with the few players who allow it.
Of our last 1,300 games, 96% were against 24 accounts with the bot rank (the integrator's count; names are removed from our logs). Our
older 7,444 games have only 548 different opposing teams, and 95% of the newest 1,216 were against a team met before. So what follows
says how well Tyranitar knows this ladder's regulars. Nothing here was measured on ordinary players.

On the newest 1,006 of our ladder games (6,497 decisions, none of them used to train `ladder.net`), by how surprised each is on average (lower is better):

| | surprise |
|---|---|
| guessing evenly | 2.986 |
| Dragonite's `human` model (`human_policy_v14`) | 2.549 |
| **`ladder.net`** | **2.127** (first guess right 35% of the time) |

Is it worth anything? `replies` takes ladder turns where the opponent's whole action was seen (1,622 of them), lets each player choose for
our side in 0.2 s, and plays the choice against what the opponent really did. The game is then played out by two copies of the first
engine's `human` player, a judge that belongs to neither engine's search. Change in win chance a turn, over Tyranitar without predictions:

| | change | 95% range |
|---|---|---|
| predicting the ladder | +1.1 points | +0.5 to +1.6 |
| the ladder and Dragonite mixed, as it starts a game | +0.7 | not worked out |
| predicting Dragonite | +1.4 | not worked out |
| Dragonite v1.4's search | +0.2 | -0.5 to +0.9 |

So predictions help on this ladder, but the network trained on it isn't shown to be better in play than the one trained on
Dragonite, even though it predicts them better. Sets were as known in hindsight, for all.

## Predicting what they bring

`picks` and `tools/picks.py` fit the networks on 7,439 ladder games. The sets they see are guessed from team preview alone: sets known in
hindsight give the answer away, because a Pokémon that stayed home shows a default set. On the newest 1,006 games with full records:

| | surprise | first guess right, of 90 |
|---|---|---|
| guessing evenly | 4.42 | 2% |
| Dragonite's rates by species | 4.31 | 5% |
| Dragonite's preview network | 4.39 | 5% |
| **`ladder.picks`** | **3.31** | **22%** |

`brought` plays our picks against what the opponent really brought, their sets as known in hindsight, with two of the first engine's
`human` players finishing each game 48 times. 0.7 s a preview. Win chance, against Tyranitar without predictions (47.9%):

| Counting on | change | 95% range |
|---|---|---|
| ladder 38%, Dragonite 38% (how a game starts unless told otherwise) | +1.2 points | +0.7 to +1.7 |
| ladder 38% | +0.5 | +0.2 to +0.8 |
| **ladder 76%** | **+1.5** | +1.0 to +2.0 |
| ladder 95% | +1.4 | +0.8 to +2.1 |
| Dragonite v1.4's preview, 1 s | +0.9 | +0.1 to +1.7 |

Always playing the likeliest plan does no better than drawing from the mix (+1.2 with the ladder at 76%), so it draws. For the ladder,
v1.2 used `TYR_TRUST=0.8/0.1/0.95`, which starts from the expectation of one of the regulars; for v1.3 see below.

It knows teams, not team-building. On teams met at least ten times before (1,073 of the newest 1,216 games) the first guess is right 24% of
the time; on teams never met (64 games), 5%, with a surprise of 4.01, hardly better than guessing evenly. The ranges above treat
games as independent, though few opponents play most of them, so the real uncertainty is larger.

## Remembering earlier games

Most ladder opponents come back with the same team. v1.4 uses what `engine/harness` remembers of them, which v1.3 was not given:

- **Their sets** (`mem=FILE`, `mw=0.9/4`). What earlier games showed goes into the harness's guesses at hidden sets. This needs nothing from Tyranitar;
  v1.3 can use it too.
- **What they brought and led.** The prediction is mixed with how often they led each pair and brought each Pokémon against anyone; the prediction
  counts as 12 games. On the ladder's later meetings that cuts the surprise from 3.29 to 2.90 and lifts the first guess from 22% to about 30%.
- **How our own leads did** (`own`). A lead that has won more against this team than our average gets a bonus at preview, shrunk as if we had 20 more
  average games. Over 7,915 ladder games, past results by lead foretold the next result about as strongly as that assumes
  (slope 1.21, 95% range 0.90 to 1.52).

`brought` over 1,006 ladder previews: what they brought before adds **+0.54 points a game** (+0.13 to +0.95) to v1.3's setting. It
leaves out our own results and the known sets.

Then games. Our ladder team met the same six teams again and again, 400 games, the same pairings in each row. Dragonite v1.5 played the six at 0.3 s a move;
our side had 1 s. The memory started empty.

| Our side | Score |
|---|---|
| v1.4 without memory | 267-133, 66.8% |
| **v1.4 with memory** | **326-74, 81.5%** (+14.8 points ± 5.6 over none) |
| v1.3, with only the sets remembered | 329-71, 82.3% |
| Dragonite v1.5 with its own memory | 258-142, 64.5% (10 of its decisions timed out) |

**Nearly all of that gain is from knowing the sets.** The two new parts, their leads and our results, added nothing to it here: -0.8 points ± 5.1. They may
still be worth the half point the replayed previews show; 400 games can't tell. The gain on the ladder will be smaller too: six opponents that never change
is the best case for a memory, and these six always play the same way.

Without memory v1.4 plays about as v1.3 does: 125-75 against Dragonite v1.5 where v1.3 had 119-81 (+3.0 points ± 8.8).

The memory file holds other players' names, so it stays out of the repository.

### v1.5: their openings, and ours

v1.4 remembers what they brought. v1.5 also uses what the harness remembers of turn 1, on turn 1 only:

- **What they did** (`op`). The prediction of their first turn is mixed with what each of their Pokémon did on turn 1 of earlier games.
- **How our own openings did** (`own`, which v1.4 already received but used only for the leads). Moves that have won more against this team get a bonus,
  shrunk the way Dragonite does it.

On 759 first turns from the ladder against teams met before, the surprise falls from 2.91 to 2.51, and playing the turns on to the end against the real reply gives
**+1.0 point of win chance a game** (+0.3 to +1.7). The same for turn 2 gave -0.3 ± 0.5 and was taken out.

In the 400 games against six returning teams above it won 336-64 (84.0%), v1.4 326-74 on the same pairings: +2.5 points ± 5.3, so no loss and no proven gain.

### Dragonite's predictions, learned again

`dragonite.net` was learned from v1.4 and now from v1.5 and v1.6 as well (`tools/match_decisions.js` turns match logs into decisions). On v1.7's decisions
the surprise falls from 2.46 to 2.24, and replayed turns against v1.7 gain 0.65 points each (+0.2 to +1.1). It changes nothing against ladder players.

Its preview predictions, `dragonite.picks`, were learned again too and **left as they were**. They foresee v1.7 far better (surprise 3.62 to 2.69) but lost games.
200 games against Dragonite v1.7 with hidden sets, no memory, 2 s a move, the same pairings:

| | Score | against v1.4 |
|---|---|---|
| v1.4 | 109-91, 54.5% | |
| v1.5 with both learned again | 93-107, 46.5% | -8.0 points ± 9.5 |
| **v1.5** (the moves only) | **113-87, 56.5%** | +2.0 ± 8.4 |

The whole difference to v1.4 came from games where we led something else than v1.4 did. Why is not known. **So against Dragonite v1.7 v1.5 is about
even with v1.4**; the two rows of v1.5 differ by 10.0 ± 8.8, and v1.5 was picked as the better of two, which flatters it a little.

### Tried and left out

At the end of a turn's time, playing the few best actions further against likely replies (`Limits::race`) gave 0.0 ± 0.4 points a turn over 2,433 turns.
It is off.

## v1.6: past turn 40, and what didn't help

From turn 40 on, versions up to v1.5 played their first legal choice, because the search counted that turn as the end of the game. v1.6 keeps searching. No ladder game
of 11,032 had got there. Otherwise it plays v1.5's games move for move (320 games with a fixed number of positions). What is new on the ladder with it is the teams' tuned spreads, see
[RESULTS.md](RESULTS.md).

**Better judgement didn't win more.** `ladder/`'s `judged` scores value networks on who won 1,006 later ladder games and 1,105 of people's. The large network of `src/value.rs`, trained
on 15,866 real games after self-play, has a log loss of 0.402 and 0.467 there, the one in use 0.418 and 0.496; the small network taught by it gets 0.409 and 0.476 at no cost in speed. In play:

| | large, slower | small, taught by it |
|---|---|---|
| Dragonite v1.7, 200 games on v1.5's pairings | -5.5 points ± 8.9 | |
| 2,433 ladder turns played on to the end, a turn | +0.1 ± 0.4 | +0.1 ± 0.3 |
| 977 turns against Dragonite v1.7, a turn | -0.1 ± 0.6 | -0.2 ± 0.5 |
| self-play at 0.1 s, 1,200 games | | 48.9% ± 2.6 |

`TYR_JUDGE=FILE` plays with such a network. v1.9 has one built in after all, see [below](#v19-a-better-judge).

## v1.7: best-of-three, open sheets

With open sheets the harness read no memory of earlier games and dropped the natures the sheets show. Dragonite's session fixed both in `engine/` (reported from here); v1.7 is Tyranitar built
on that and set up to use it: `eng:2000:ots:pv=7500:ad:mem=FILE:mw=0.9/4/0.35:own:op:tp:path=...` with `TYR_TRUST=0.3/0.05/0.5/0.95`. The last number of `mw` makes a game the opponent lost
count 0.35 times as much, since people change their plan after a loss. With closed sheets it plays as v1.6 does.

500 best-of-three matches each in Showdown against Dragonite v1.7, tuned Team S against the teams of recent ladder opponents, 0.15 s a move, the same opponents and seeds. In half of
the matches Dragonite remembers the earlier games too.

| | v1.6's setup | v1.7 | difference |
|---|---|---|---|
| matches won | 67.0% | 70.4% | +3.4 ± 5.4 |
| games won | 61.9% | 64.4% | +2.5 ± 3.7 |
| second and later games | 59.7% | 63.1% | +3.4 ± 4.9 |

So it is no worse, and probably a little better; the test can't tell which of the changes does it. The opponents' stat points came from the lists the engine guesses from,
which may flatter the natures somewhat.

Ladder checks with open sheets and the tuned teams: 3,377 decisions, no illegal move and no fallback; slowest move 2.04 s, slowest preview 7.7 s, largest process 96 MB.

## v1.9: a better judge

*Replaced by v1.10's, below.*

Salamence v1.0 beat v1.7 1,219-1,031. Swapping the two engines' previews and play showed neither half alone to blame, and Salamence's network tells who wins recorded games much better than ours did.
So `data/judge.net` learned from it, starting from the large network of v1.6: 3 million positions of quick games by Salamence's policy, the target nine parts Salamence's own win chance and one part the result.
**Its judgement is therefore largely Salamence's, not Tyranitar's own discovery.** Log loss on who won, each scaled to fit:

| | 800 games against Salamence | 1,006 ladder games | 1,230 of people's |
|---|---|---|---|
| `value.net` (v1.8) | 0.450 | 0.414 | 0.494 |
| Dragonite's (v1.6) | 0.424 | 0.413 | 0.475 |
| **`judge.net`** | **0.406** | **0.405** | **0.459** |
| Salamence's | 0.398 | 0.404 | 0.451 |

It takes two and a half times as long a position. Letting the small network narrow the moves inside the tree gives most of that back: 1,120 positions in 200 ms against 1,220 (about half before).
v1.6 had found that better judgement didn't win more; that network was slower and its judgement less of a step up.

"Old build" is v1.8 with the fixes and predictions listed below and the small network (in the first row also with the guesses at the back). Hidden sets, no memory unless said:

| | v1.9 | old build on the same games | difference |
|---|---|---|---|
| the old build itself, 1,600 games, 0.5 s, 100 tournament teams | **56.2% ± 2.4** | | |
| Dragonite v1.7, 1,000 games, 0.5 s, 100 tournament teams | **57.0% ± 3.1** | 55.5% | +1.5 ± 4.1 |
| Dragonite v1.7, 660 games, 2 s, our 15 teams, both remember | 52.4% ± 3.8 | 52.4% | 0.0 ± 5.3 |
| Salamence v1.0, 480 games, 0.7 s, 100 tournament teams | 48.3% ± 4.5 | 42.1% | +6.2 ± 5.9 |

So it is clearly stronger than the old build head to head and against Salamence, and no gain is shown against Dragonite, which the old build beat too. Salamence is still about even or a little ahead;
it ran on a machine without the instructions it is fastest with, which flatters us.

**Open sheets**, with the settings for best of three, single games: 56.8% ± 3.1 against v1.8 (568-432, 0.5 s a move), but 43.3% ± 4.4 against Salamence v1.0 (480 games, 0.7 s), which is clearly ahead there.
Without our predictions it was 40.6% ± 4.4.

Also in v1.9: Protect and Supreme Overlord fixed; Revival Blessing brings back whoever leaves us best off; `ladder.net`, `dragonite.net` and `people.net` learned again from more games;
the unseen Pokémon behind the leads are guessed from the pick predictions (the likeliest pair is right 49% of the time, 17% at random; no gain in play, 49.0% ± 3.1).

**Tried and left out.** Predictions of Salamence's moves: right first 36% of the time against 32%, worth +0.02 ± 0.38 points a turn. The network's value after a short search as a teacher: no better at
telling who wins. The small network taught the same way: 49.5% ± 4.9. No predictions at all, always the likeliest move: no gain.

Ladder checks, closed and open sheets, ten games at once: 3,579 decisions, no illegal move and no fallback; slowest move 2.4 s, slowest preview 7.9 s, largest process 55 MB.

## v1.10: a judge taught by results

v1.9's judge had learned mostly what Salamence thinks of a position. How good is that? 4,000 openings and 4,000 later positions of quick games, on 100 tournament teams
neither had trained on, were each played out 32 times by Salamence's policy, and the judges asked who would win. Typical error in win chance (root mean square, the luck of 32 games taken off):

| | openings | later positions |
|---|---|---|
| `judge.net` (v1.9) | 12.5 points | 10.7 |
| Salamence's | 11.9 | 9.8 |
| **`judge.net` (v1.10)** | **10.7** | **9.6** |

So the new one, starting from the old, learned from results alone: 1.8 million positions of 600,000 quick games (an opening and two later ones each), the target being the share of eight more quick games that were won from there
(`tools/rolls`, then `tools/train.py` with four epochs). It is as fast as before, and nothing else changed. On teams it trained on the error at openings is 9.1.

Against v1.9, 2 s a move, 1.5 s of preview, 100 tournament teams:

| | won-lost | score |
|---|---|---|
| open sheets | 427-373 | 53.4% ± 3.5 |
| hidden sheets | 422-378 | 52.8% ± 3.5 |
| **together** | **849-751** | **53.1% ± 2.4** |

Against others it isn't shown to be better, only no worse. The same games for both:

| | v1.10 | v1.9 | difference |
|---|---|---|---|
| Salamence v1.0, open, 480 games, 0.7 s | 42.5% | 43.3% | -0.8 ± 5.5 |
| Salamence v1.0, hidden, 480 games, 0.7 s | 47.7% | 48.3% | -0.6 ± 6.0 |
| Dragonite v1.7, hidden, 1,000 games, 0.5 s | 58.5% | 57.0% | +1.5 ± 4.1 |

**What the search is worth.** v1.9 without any look-ahead (the first turn's game only) scored 45.2% ± 4.0 against itself with it (600 games, 2 s, open sheets): about five points for all of it.

**Tried and left out**, against v1.9, open sheets unless said:

| | 0.5 s a move | 2 s a move |
|---|---|---|
| first turn's game filled by the small network, the best of it again by the large one | 55.2% ± 3.4 | 47.8% ± 4.0; hidden sheets 45.3% ± 4.0 |
| the same with real odds instead of middle rolls | 55.5% ± 3.4 | |
| the same, always keeping Protect and a switch in later turns | 51.7% ± 3.5 | |
| four guesses at the sets instead of eight | 54.0% ± 3.5 | |
| luck of the dice taken out of what a deeper look says, mildly / strongly | | 48.2% ± 4.0 / 51.0% ± 4.0 |

What saves time wins at half a second and loses at two: test at the time it will play with.

Ladder checks, closed and open sheets, ten games at once: 420 games, 3,181 decisions, no illegal move and no fallback; five times Showdown refused a Protect that a hidden Imprison sealed, and the next choice was legal. Slowest move 2.0 s, slowest preview 7.8 s, largest process 54 MB.

## v1.11: play the favourite, and count on predictions only where they fit

Three candidates with a better judge came out even with v1.10: 798-800, 831-769 (51.9% ± 2.5) and 1,620-1,580 (50.6% ± 1.7). So the question became what else costs games. Two programs answered it with
the same positions for everyone: both sides' choices of two players are played out by Salamence's policy, 200 games each to look and to confirm, open sheets, 0.3 s a move. In win chance a game and side:

| Change to v1.10 | confirmed on held-back games |
|---|---|
| **no predictions in a turn's search, and always the likeliest action** | **+4.6 points ± 2.5** |
| the third candidate with both | +5.3 ± 2.8 |
| the third candidate, only always the likeliest | +1.9 |
| Salamence v1.0 for comparison | +3.8 ± 2.5 |

Real dice instead of middle rolls in the first turn's game, a bonus for Protect and a wider first game gained nothing.

**On the ladder the predictions stay.** Its regulars do what `ladder.net` expects of them; other engines don't. `replies` on 7,088 turns of 6,137 ladder games played after the networks were trained, 0.2 s a choice, always the likeliest,
change in win chance a turn when the predictions are dropped:

| judged by | |
|---|---|
| our simulator and network | -1.2 points ± 0.3 |
| the first engine's | -0.9 ± 0.3 |
| playing on to the end | -1.0 ± 0.4 |

Playing the likeliest instead of drawing costs nothing there (0.0 ± 0.1). So there are two settings:

- **on the ladder `TYR_TURN=0.95`** (as v1.10 did),
- against other engines nothing (0 is built in). `trust` in the info line then stays 0.00.

At team preview both still count on what is predicted and draw from the mix; `TYR_TRUST` is as before. `TYR_SHARP=1 TYR_TURN=0.95` plays as v1.10 did.

The third candidate's parts are in it too:

- **A larger judge** (462,000 numbers instead of 200,000), which learned the average judgement of four, and results: `strong` plays the games, `tools/train.py` the four, `tools/distill.py` the one. On the turns of
  recorded matches its log loss is 0.390, v1.10's 0.394. The second small network (`data/brief.net`), taught by it, narrows the actions looked at inside the tree; `value.net` is still what the predictions see.
- **A switch in the middle of a turn** (U-turn, Eject Button): the rest of the turn is now played before the position is judged. Before, the search took the turn as over.
- At preview, plans that share Pokémon learn from each other's games.
- `dragonite.net` learned again from newer versions, and `salamence.net` is new; `TYR_TRUST` can name its chance as a fourth of five values.

Against v1.10, 2 s a move, 1.5 s of preview, 100 tournament teams, no predictions in the turns:

| | won-lost | score |
|---|---|---|
| open sheets | 463-337 | 57.9% ± 3.4 |
| hidden sheets | 425-375 | 53.1% ± 3.5 |
| **together** | **888-712** | **55.5% ± 2.4** |

The rule was fixed before the first game: 1,600 games, passed at z ≥ 2.80, else 1,600 more. z was 4.4. The same games for both against others:

| | v1.11 | v1.10 | difference |
|---|---|---|---|
| Salamence v1.0, open, 480 games, 0.7 s | 48.1% | 42.5% | +5.6 ± 6.0 |
| Salamence v1.0, hidden, 480 games, 0.7 s | 50.4% | 47.7% | +2.7 ± 6.1 |
| Dragonite v1.7, hidden, 1,000 games, 0.5 s | 60.8% | 58.5% | +2.3 ± 4.1 |

The ladder's exact setup (`TYR_TURN=0.95`, 2 s, 7.5 s of preview) against v1.10 with the same, our 15 teams, each remembering its own earlier games:

| | won-lost | score |
|---|---|---|
| open sheets | 205-195 | 51.2% ± 4.9 |
| hidden sheets | 220-180 | 55.0% ± 4.9 |
| **together** | **425-375** | **53.1% ± 3.5** |

**On real ladder turns it is no better than v1.10.** On the 7,088 turns above, as set up for the ladder: 0.0 ± 0.3 points a turn by each one's own judge, -0.1 ± 0.2 by the first engine's, -0.1 ± 0.3 played out. The gain is against engines.

Ladder checks in that setup, closed and open sheets, ten games at once: 420 games, 3,191 decisions, no error, no illegal move, no fallback. Slowest move 2.0 s, slowest preview 7.8 s, largest process 47 MB. The first
run had eight fallbacks: when Zoroark falls while it looks like a partner, the harness's record can show nobody of theirs standing, and only Protect was left to choose. Whoever is known to be alive now takes the slot.

**Known weakness: it dawdles in won games.** Once every action looks certain to win, the favourite is any of them, and it can spend twenty turns on Ally Switch and Protect; one game in 200 against a random player was lost that way. v1.10
does it as often (10 of 200 games over ten turns for both).

## v1.12: knowing the two ladders

On the ladder v1.11 wins by foreseeing what its regulars do, so v1.12 foresees them better. Our opponents there are few (in the newest 2,287 games 38 players, the ten commonest in 90% of the games),
and what they play changes from day to day.

- **A larger predictor of moves** (`Knows` in `src/foresee.rs`, 114,000 numbers, `tools/knows.py`) that also sees who acts and on whom, items, HP, who moves first, what falls, last moves, boosts and field. The old one saw how an action
  scores, not which Pokémon does it.
- **The predictor of what they bring, fitted again.** `ladder.picks` was from 7,439 older games and had gone stale: on newer ones it was hardly better than guessing evenly. **Fit both again with every version**, with more weight on the newest games.
- **A pair for each ladder.** Best-of-three has regulars of its own, one of them in 46% of our matches, and the predictors had never learned from it. `open.net` and `open.picks` learned from 6,994 of our public replays
  (`tools/bo3_games.py`) and the newer games of the normal ladder. `TYR_LADDER=open` chooses them. One pair for both did worse on the normal ladder.
- **More weight on them**: `TYR_TRUST=0.9/0.02/0.05/0.95` on both ladders.
- **`press`**: a won position is worth a little more when it is closer to its end (0.05 at most). v1.11 stalled in games it had won: against a player that picks at random 14 of 600 games went past turn ten, now 3, and it lost 4, now 1.
- Zoroark: when its partner falls and the disguised one still stands, the right Pokémon acts.

On games played after everything it learned from (surprise: lower is better; the first guess, of 39 actions on average, or 90 plans):

| | v1.11 | v1.12's kind |
|---|---|---|
| moves, normal ladder, 15,794 decisions | 2.043, first guess right 38.1% | **1.894, 41.8%** |
| picks, normal ladder, 1,742 games | 4.088, 10.6% | **3.122, 23.4%** |
| the same, with what is remembered of the player | 3.25 | **2.82** |
| moves, best of three, 13,533 decisions | 2.134, 35.5% (`people.net`) | **1.924, 40.4%** |
| picks, best of three, 1,749 games | 3.776, 7.3% (`people.picks`) | **2.724, 31.1%** |

What shipped was fitted again on all games, those too. Change in win chance a turn over v1.11's settings on the same games (`replies`, 0.2 s a choice):

| judged by | normal ladder, 12,493 turns | best of three, 5,396 turns |
|---|---|---|
| our simulator and network | +0.62 points ± 0.19 | +1.01 ± 0.34 |
| the first engine's | +0.47 ± 0.17 | +0.67 ± 0.30 |
| playing on to the end | +0.46 ± 0.24 | +1.23 ± 0.43 |

And at team preview (`brought`): +0.85 points a game ± 0.37 on the normal ladder, +1.0 ± 0.7 in best of three.

Telling the predictor who the opponent is, or its exact team, added next to nothing (1.880 against 1.895).

The rule, fixed before the first result: v1.12 passes if it gains on real ladder turns by more than the error with no judge clearly against it and isn't behind v1.11 in games with the ladder's setup, is no worse against Salamence and Dragonite, and makes
no mistakes. This isn't the rule v1.11 had to pass (a match at 2 s a move): off the ladder the two play nearly the same, as predictions are off in turns there.

| against | games | v1.11 | v1.12 | difference |
|---|---|---|---|---|
| v1.11, the ladder's setup, half open and half hidden | 800 | | 52.8% ± 3.5 | not behind; the lead is inside the error |
| Salamence v1.0, open sheets, 0.7 s | 480 | 48.1% | 44.2% | -4.0 ± 5.7 |
| the same, hidden | 480 | 50.4% | 47.1% | -3.3 ± 5.9 |
| Salamence, both | 960 | 49.3% | 45.6% | **-3.6 ± 4.1** |
| Dragonite v1.7, hidden, 0.5 s | 1,000 | 60.8% | 61.4% | +0.6 ± 4.0 |

Each line from the second on is the same games for both versions. Salamence is inside the error, as the rule asked, but only just, and both halves lean the same way: **v1.12 may be a little weaker than v1.11 against Salamence**,
where predictions made for the ladder don't fit. Matches against engines are where to look first next time.

Safety, 420 games with the ladder's settings: no errors, illegal moves or fallbacks; slowest move 2.0 s, slowest preview 7.8 s, with 130 restarts in the middle of games.

## v1.13: looking at better moves

v1.12 lost to Salamence v1.5 with open sheets (43.8% ± 2.3) and hidden ones (42.5% ± 2.2), and two better judges had changed nothing in matches. So we put parts of one engine into the other and played them in the simulator,
everything known to both, on the 15 teams of our big matches:

| Salamence v1.5 with | against | games | score |
|---|---|---|---|
| its own preview, our moves | v1.12 (0.5 s) | 1,600 | 49.7% ± 2.4 |
| its own moves, the same fours brought | v1.12 (2 s) | 1,200 | 53.9% ± 2.5 |
| the same, but our judge | v1.12 (2 s) | 1,200 | 55.1% ± 2.5 |
| the same, but our judge and our choice of moves to search | v1.12 (3.4 s for it, 2 s for us) | 800 | 49.6% ± 3.1 |

Neither its preview nor its judge nor its way of searching gives anything we can measure. **What it has over us is the choice of moves to look at**: a trained network, where ours were rough scores and a small judge's glance.

- **`data/moves.net`** (`src/policy.rs`, 541,000 numbers). It reads the Pokémon as the judge does, then every action of each (who, with what, at whom, what it does, whether it goes first or takes out its target), then pairs of actions together.
- **What it learned from**: 1.06 million positions of quick games by Salamence's own move network, with 5 to 25% random moves so that odd positions come up too. The goal was that network's chances for every action (`tools/policy.py`; the rows
  come from `rows` in `tools/salamence.patch`).
- **How good it is**: on positions held out it has the same first choice 58.5% of the time. Where there are 20 actions or more, its six likeliest hold 66% of the chance, v1.12's eight held 50% and Salamence's own six 72%.
- **More positions for the same time**: 11,300 a decision at 2 s instead of 7,400, because choosing no longer takes a glance at every pair.

Used only after the first move it scored 51.1% ± 3.2 against v1.12 in the simulator, used for the first as well 53.5% ± 3.1 (the same 800 games); the second went on. The rule, fixed beforehand: beat v1.12 at 2 s a move, not behind with open or hidden sheets, no worse against
Salamence and Dragonite, no mistakes.

| against | games | v1.12 | v1.13 | difference |
|---|---|---|---|---|
| **v1.12, 2 s a move** | 1,600 | | **865-735, 54.1% ± 2.4** | |
| the same, open sheets | 800 | | 53.1% ± 3.5 | |
| the same, hidden | 800 | | 55.0% ± 3.4 | |
| Salamence v1.0, open sheets, 0.7 s | 480 | 44.2% | 55.4% | +11.2 ± 5.8 |
| the same, hidden | 480 | 47.1% | 55.8% | +8.8 ± 5.6 |
| Salamence, both | 960 | 45.6% | 55.6% | **+10.0 ± 4.0** |
| Dragonite v1.7, hidden, 0.5 s | 1,000 | 61.4% | 63.7% | +2.3 ± 3.8 |

Each line from Salamence on is the same games for both versions. The network was taught by Salamence's, so part of the gain against Salamence may come from knowing how it thinks.

Not measured: whether it does better on the ladder, where the ladder's settings stay as v1.12's. Safety, 420 games with those settings: no errors or illegal moves; slowest move 2.0 s, slowest preview 7.7 s, with 143 restarts in the middle of games.

## v1.14: the ladder's predictors fitted again

The networks that foresee what ladder opponents do and bring were days old, and they go stale in about three. All four (`ladder.net`, `ladder.picks`, `open.net`, `open.picks`) are fitted again with the newest games. Nothing else in the engine changed.

| games neither version learned from | v1.13: surprise, first guess right | v1.14 |
|---|---|---|
| moves, normal ladder, 1,523 games of Dec 30 | 2.172, 35.4% | **2.069, 37.1%** |
| picks, the same games | 3.982, 8.0% | **2.977, 26.6%** |
| moves, best of three, newest 1,867 games | 2.131, 35.3% | **1.988, 39.0%** |
| picks, the same games | 3.756, 19.3% | **2.496, 38.6%** |

Replayed on the normal ladder's games of Dec 30, in points of win chance: **previews +1.09 a game (95% +0.70 to +1.48)**; turns +0.13 (-0.05 to +0.31), within the error. The gain for best of three wasn't measured.

**The gain comes from opponents we had already met.** Those 1,523 games were against only 19 opponents, nearly all bots. Split afterwards by whether we had played them before that day:

| opponents | games | v1.14 over v1.13 | v1.14 over no prediction |
|---|---|---|---|
| 17 met before | 977 | **+1.47** (+0.92 to +2.03) | +4.89 (+4.22 to +5.55) |
| 2 new | 546 | +0.35 (-0.19 to +0.90) | -0.12 (-0.92 to +0.68) |

Against the two new ones, counting on any prediction was worth nothing we can measure. The ranges here and above treat every game as separate; with so few opponents the true uncertainty is larger.

**It missed the rule fixed beforehand, and the owner chose to send it anyway.** The rule asked for at least 50% against v1.13 at the ladder's settings; it scored 48.9%. Games between engines barely test how well ladder opponents are foreseen, but every result against engines leans about a point down, so a small loss there can't be ruled out:

| against | games | v1.13 | v1.14 | difference |
|---|---|---|---|---|
| v1.13, the ladder's settings, open and hidden | 800 | | 391-409, 48.9% ± 3.5 | |
| Salamence v1.0, open and hidden | 960 | 55.6% | 54.9% | -0.7 ± 4.0 |
| Dragonite v1.7, hidden | 1,000 | 63.7% | 62.8% | -0.9 ± 3.7 |

**Tried and left out: guessing hidden sets better.** Spreading the guessed sets more evenly scored 50.5% ± 3.5 against v1.13 (800 games; 52% was needed). Knowing every hidden set would give 58.1% ± 4.4, but true items alone gave 50.2%, moves alone 53.3% and stat points alone 53.3% (± 4.5 each), so no single part promised enough.

Safety, 420 games on the final build with the ladder's settings: no errors or illegal moves; slowest move 2.0 s, slowest preview 7.7 s, with 144 restarts in the middle of games.

## Predicting people

v1.3's reason to be: the ladder networks know our regulars, nearly all bots. `tools/replay_games.py` reads public best-of-three replays with open
team sheets, where moves, items, abilities and natures are shown and only stat points must be guessed. `people.picks` learned from 10,622 previews and
`people.net` from 61,711 decisions, starting from `ladder.net`. On the newest fifth of the matches, which neither saw:

| First guess right | what they bring, of 90 | what they do in a turn |
|---|---|---|
| `ladder` networks | 5.9% (surprise 4.22) | 27.5% (2.56) |
| **`people` networks** | **10.1% (3.77)** | **30.2% (2.40)** |

**Knowing people better is worth very little in play.** The replay tests above, with v1.3's settings against v1.2's over the same games, in points of win chance:

| | v1.3 over v1.2 | 95% range |
|---|---|---|
| picks against people, 4,645 previews (other games than above) | +0.16 a game | +0.03 to +0.29 |
| moves against people, 3,909 turns | -0.09 a turn | -0.29 to +0.11 |
| picks against our ladder's regulars, 1,006 previews | -0.12 a game | -0.39 to +0.15 |
| moves against our ladder's regulars, 2,433 turns | -0.08 a turn | -0.32 to +0.16 |

With people the settings are those a game starts with (1.2: ladder 0.4, Dragonite 0.4; 1.3: 0.3, 0.3, people 0.25); against the regulars, the ones for the ladder (1.2: 0.8/0.1; 1.3:
0.65/0.05/0.2). Counting on *some* sensible prediction gives nearly all of the gain, +1.4 points a preview over none; which one matters little. So v1.3
should play about as well as v1.2.

Against people, Dragonite v1.4's search given 0.2 s a turn chose as well as Tyranitar did (0.0 points apart, 95% -0.8 to +0.8).

`TYR_TRUST` now has four values, `LADDER/DRAGONITE/PEOPLE/CAP`. For the ladder: `TYR_TRUST=0.65/0.05/0.2/0.95`.

The ladder's setting, from v1.5 on with `op`: `eng:2000:cts:pv=7500:ad:mem=FILE:mw=0.9/4:own:op:tp:path=…/tyranitar-engine`.

## When to Mega Evolve

Tyranitar Mega Evolves with the first move it can. `Limits::hold` lets the search also try its best Mega turns without the Mega Evolution, and `shy` says how much
better that has to look. **Both are off, because no gain was shown.** `ladder/`'s `holds` takes turns where our side could Mega Evolve and plays them on to the end
against the real reply, with the first engine's `human` player on both sides. Points of win chance a decision, ± 95%:

| | 664 ladder turns | 1,951 of people's | 954 more of people's |
|---|---|---|---|
| the best Mega turn, held instead | -8.5 ± 1.1 | -5.7 ± 0.6 | -5.5 ± 1.1 |
| the option, free to use (held on about 30%) | 0.0 ± 0.6 | 0.0 ± 0.4 | +0.2 ± 0.5 |
| the option, 4 points better or not at all (11-14%) | +0.1 ± 0.6 | +0.3 ± 0.3 | +0.1 ± 0.5 |

The middle column chose the 4 points; the other two check it, and together give +0.1 ± 0.4. Holding back does win some turns, but which ones is hard to tell: picking by half
of the playouts and counting with the other half gained 0.3 points at best. No species was clearly better held. The test can't see what surprise is worth. People hold back 26-29% of the time
when they could Mega Evolve, our ladder opponents 7.5%.

## Limits

- **It hardly plays ordinary players.** v1.2 is on the ladder, where nearly all opponents are bots. The results against people above are replayed
  turns and previews, not games. On the ladder v1.2 won 73 of 110 (66%) while Dragonite v1.5 won 68 of 100 on the same account in the same two hours. v1.3 won
  126 of its first 201 (63%). In the first 164 it won 37 of 48 first meetings but 70 of 116 against players met before; v1.4 is for those.
- **It has studied Dragonite.** Dragonite hasn't studied it back. The gains against others are smaller.
- Predictions are for each turn's first move only; deeper in the tree both sides play balanced.
- It always Mega Evolves as soon as it can; see below for what that costs.

## Repeating it

`versus/` plays it with `player=1 ms=2000`. Set `VGC_EVAL_WEIGHTS` and `VGC_HUMAN` to Dragonite's networks as well as naming them in its
spec, or its previews use the default ones. After a change here that breaks the match program, `tools/versus.patch` is what it needs.

With hidden sets, in the harness:

```bash
cargo build --release --manifest-path tyranitar/ladder/Cargo.toml
```

and then `engine/harness/battle.js` with `--p1 eng:2000:cts:pv=7500:ad:tp:path=../tyranitar/ladder/target/release/tyranitar-engine`. `ad` tells it what
the opponent did. With memory, add `mem=FILE:mw=0.9/4:own`. On the ladder also set `TYR_TURN=0.95 TYR_TRUST=0.9/0.02/0.05/0.95`, and in best of three `TYR_LADDER=open` too. `TYR_WORLDS`, `TYR_TRUST`, `TYR_TURN` and `TYR_SHARP` are described in `ladder/src/main.rs`.

The ladder networks: `tools/ladder_decisions.js` turns ladder games into decisions, `ladder/`'s `decisions` turns those into inputs, and
`tools/knows.py` fits it (`tools/foresee.py`, with `decisions`' `plain`, fits the smaller kind). `tools/bo3_games.py` gets best-of-three games from public replays. With `PREVIEW=BOOK.json` the same script guesses sets from preview alone, for `picks` and
`tools/picks.py`. `replies` and `brought` are the tests above. `selfplay` writes training games, `foresee` does the same for games against
Dragonite, and `arena` plays two settings against each other.
