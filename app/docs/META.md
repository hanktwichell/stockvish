# Forecasting the meta

What will people bring to the next major, and what beats it? `scripts/meta` answers both from the tournaments played so far.
This page says how, and how it was tested. **The first half was written, committed and pushed before any Pokémon Champions
result was opened**; the results below it came after.

## Data

- **Majors:** the full standings, round-by-round pairings and team lists of the Regionals, Internationals and Worlds from
  September 2025 on, from pokedata.ovh's own downloads: 28 in Scarlet/Violet (Regulations H, F, I), 16 in Champions (M-A,
  M-B, M-C).
- **Online:** every tournament of 60 players or more on play.limitlesstcg.com since August 2025, from its public API.
  Events with other rules (no items, monotype, metronome…) are left out by name.
- Players' names are used only to join a team to its results and to know the same player at another event (as a hash). None
  are written to the repository; the raw files stay in `cache/`, which isn't committed.

## The forecast (`forecast.py`)

A Pokémon's usage is the weighted mean of its usage at earlier events of the regulation. Newer (half gone after about nine
days at majors, two weeks online), larger, and same-region events count for more; an online event counts for about a sixth
of a major. That mean is then moved by how online usage has shifted since those majors, and by how the meta answers
results: Pokémon that won more than half their games or were over-represented at the top go up.

The forecast is also turned into a **field of whole teams**: real teams from earlier events, re-weighted until their usage
is the forecast's. That gives pairs, and something to test a team against.

## What to bring (`matchup.py`)

From who beat whom at earlier majors: what each Pokémon, held item and move is worth, what each Pokémon does against each
of the other side's, and how good the players are (so a strong player's team isn't mistaken for a strong team). Online
events add each team's record. A team's rating is its expected win rate against the forecast field between equal players.

## The blind test: rules set beforehand

1. **Made on the season before.** Every number in the forecaster was set on the 28 Scarlet/Violet majors. While `FROZEN`
   doesn't exist, `data.py` refuses to hand out Champions events at all.
2. **Frozen in public.** `FROZEN` holds the fingerprints of the four files the forecast depends on, and one of all the
   tournament files. It is pushed before the test. `blind.py` refuses to run if a file has changed since.
3. **Only the past.** Each major is forecast from majors that began at least two days earlier (events of the same weekend
   don't see each other) and online events of earlier days. `honest.py` proves it by damage: it replaces the event itself
   and everything after it with nonsense, and the forecast must not move.
4. **One run,** on all 16, reported whole. Anything changed afterwards is reported as not blind.

**What is measured.** Main number: the share of team slots forecast right (100% would be every Pokémon at exactly its real
usage). Against it: "same as the last major", "mean of the last three", "the last three weeks online", and a ceiling, what
even a perfect forecast would score given that players are a random draw. For teams: the real win rate of the fifth of the
field rated best before the event, down to the fifth rated worst; and how players did who brought at least five of the six
of one of the ten best-rated teams, against copying the last top 8 or the most popular teams.

**What I had already seen of Champions** when the forecaster was made: the team that won Worlds, seen while checking
a file's format; names and placings of a few top M-C and M-D teams in this repository's own documents (the Las Vegas top 8 among
them); one item share (Rillaboom in M-D); and a general idea of M-C and M-D usage from earlier work on this app. None of
it went into the code, which names no Pokémon outside of spelling rules. Before the freeze the sealed files were checked
only for whether they can be read, and for names the Pokédex doesn't know.

**On the season it was made on** (so not blind; leaving a whole regulation out while setting the numbers costs 0.2 to 0.7
points):

| | forecast | last major | last three | online | ceiling |
|---|---|---|---|---|---|
| Team slots right | **90.5%** | 84.0% | 84.3% | 88.4% | 93.7% |
| Top 10 right | **8.9** | | 8.2 | 8.7 | |
| Average error, Pokémon at 3% or more | **1.8 points** | | 3.0 | 2.2 | |

Direction of changes of three points or more since the last major: 330 of 376 right. Fifths of the field from best-rated to
worst: 56.5%, 53.5%, 50.7%, 48.1%, 40.8% of matches won. Players near one of the ten best-rated teams won 55.1%; near the
last top 8, 52.5%; near the most popular teams, 52.3%.

**What I expect from Champions:** about the same, a little worse. Forecast near 90%, ahead of all three guesses at three
events in four or more; top fifth above 54% of matches and bottom fifth below 45%. If it falls well short, that is the result.

---

## The result

Frozen in commit `33a4334b2` (24 December 2026, 11:29 UTC), again in `e1007c394` (11:31) after the first run crashed
before it computed anything (one word: the count of Megas couldn't take Scarlet/Violet events, which have none; the older
season's results stayed the same to the last digit). Two more starts ran out of time and memory without printing a result;
`onebyone.py` then ran the same frozen files one event at a time. The full output is in `scripts/meta/results/`.

| Date | Major | Reg | Teams | Forecast | Last major | Last three | Online | Ceiling | Big moves right | Won by best / worst fifth |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-05-29 | Indianapolis | M-A | 1010 | **87.6** | 14.8 | 14.3 | 89.2 | 96.0 | 74 of 75 | 55.0 / 42.3 |
| 2026-06-06 | Turin | M-A | 938 | **88.9** | 88.0 | 88.0 | 86.8 | 96.1 | 11 of 13 | 57.5 / 41.2 |
| 2026-06-12 | NAIC | M-A | 1090 | **87.0** | 86.2 | 85.8 | 83.7 | 96.1 | 8 of 14 | 59.0 / 39.3 |
| 2026-08-28 | Worlds | M-B | 394 | **83.2** | 74.8 | 75.6 | 83.2 | 94.6 | 26 of 29 | 53.6 / 49.7 |
| 2026-09-18 | Baltimore | M-C | 1073 | **89.2** | 52.7 | 52.0 | 88.7 | 96.0 | 37 of 37 | 52.9 / 42.4 |
| 2026-09-26 | Brisbane | M-C | 325 | **87.8** | 86.7 | 86.7 | 85.7 | 92.8 | 15 of 20 | 60.0 / 41.3 |
| 2026-09-26 | Frankfurt | M-C | 1126 | **91.5** | 89.1 | 89.1 | 89.0 | 95.9 | 11 of 12 | 53.4 / 44.8 |
| 2026-10-03 | Recife | M-C | 220 | **86.4** | 85.0 | 83.8 | 84.5 | 91.6 | 14 of 16 | 57.9 / 36.5 |
| 2026-10-09 | Louisville | M-C | 1009 | **87.6** | 87.3 | 83.4 | 86.5 | 95.9 | 10 of 15 | 56.1 / 40.8 |
| 2026-10-17 | Nice | M-C | 859 | **88.3** | 90.3 | 84.9 | 87.5 | 95.9 | 4 of 9 | 53.5 / 43.8 |
| 2026-10-24 | Puebla | M-C | 333 | **86.8** | 86.8 | 86.3 | 86.6 | 93.1 | 12 of 15 | 57.8 / 38.7 |
| 2026-10-31 | Gdansk | M-C | 756 | **91.3** | 86.4 | 89.7 | 87.9 | 95.2 | 17 of 17 | 56.9 / 42.2 |
| 2026-11-14 | Buenos Aires | M-C | 126 | **83.8** | 85.1 | 83.5 | 78.5 | 90.7 | 13 of 18 | 53.8 / 47.3 |
| 2026-11-20 | Latin America | M-C | 651 | **92.7** | 88.2 | 89.0 | 90.6 | 95.1 | 11 of 11 | 53.4 / 42.3 |
| 2026-11-28 | Stuttgart | M-C | 980 | **92.5** | 91.1 | 90.4 | 91.8 | 95.8 | 5 of 9 | 54.5 / 42.4 |
| 2026-12-04 | Las Vegas | M-C | 978 | **93.6** | 93.3 | 93.5 | 91.6 | 95.7 | 3 of 3 | 54.3 / 40.3 |
| | **Average** | | | **88.6** | 80.4 | 79.8 | 87.0 | 94.8 | **271 of 313** | **55.6 / 42.2** |

**It works, about as well as expected.** Better than "same as the last major" at 14 of 16 majors, than the mean of the last
three at 16 of 16, than three weeks of online play at 15 of 16. On average 8.8 of the real top 10 Pokémon and 18.4 of the
top 20 were named beforehand, 7.3 of the top 8 Mega Evolutions, and the average error for a Pokémon at 3% or more was 2.3
points. Of the changes of three points or more since the last major, 87% went the way it said.

**Where it's weak:**

- **Online play does most of the work.** The forecast adds 1.7 points to it on average; the ceiling is another 6 away.
- **Worlds** was the worst (83%), and there the team ratings meant next to nothing (best fifth 53.6%, worst 49.7%): 11 weeks
  without a major, an invited field, a new regulation.
- **The first major of a regulation** can only be read from online play: Indianapolis was slightly worse than online alone.
- **"What to bring" is a nudge, not a secret weapon.** Players near one of its ten best-rated teams won 53.7% of their matches
  (1,517 players), against 52.9% near the last top 8 and 51.7% near the most popular teams. The lead over simply copying
  the last top 8 is within chance. What it does tell well is which builds to avoid: the worst-rated fifth won 42.2%, at
  16 of 16 majors less than the best-rated.
- Teams alone pick the winner of a match 55.7% of the time, with the players' past results 57.6%. Most of a match is played,
  not built.

---

## What happened this season

**Reg M-A (May and June).** Basculegion (50%), Kingambit (48%) and Garchomp (45%) led the first event, Indianapolis. What
did best there was Eternal Floette, 5.7 points of win rate above the average team, and it grew from 21% to 30% to 37% over
the next two majors. Sinistcha rose with it, 17% to 29%. Aerodactyl, at 22%, won less than average and fell to 13%.

**Reg M-B (Worlds, August).** Kingambit (53%), Charizard (45%), Incineroar (41%) and Garchomp (40%). Little separated the
teams: hardly any Pokémon won clearly more or less than the others.

**Reg M-C (September to December).** Rillaboom came in at 55% of teams in Baltimore and never fell under 41%.
- *Salamence and Gholdengo* started at 37% and 31% and were answered: 8% and 19% by Nice. Salamence came back to 19% and
  won Stuttgart, where it was on 38% of the top 32.
- *Garchomp* went the other way, from 15% to 43% by Puebla, then down to 23% by Stuttgart.
- *Kingambit* was over-represented on top nearly everywhere (56% of the top 32 on 29% of the teams in Gdańsk). It is
  the only one that won more than average at all 12 majors, and yet it climbed only slowly, from 20% to 30%.
- *Basculegion* won more than average again and again and doubled, from 13% in Puebla to 25% in Gdańsk a week later.
- *Tyranitar, Milotic and Indeedee-F* kept losing more than average and never took off. A Tyranitar team still won twice.

**How the meta answers** (`response.py`, all 44 majors since September 2025): a Pokémon's share at the next major goes up 7%
of itself after it clearly won more than average, and down 9% after it clearly won less; up 13% if it was at least twice as
common in the top 32 as in the field, down 12% if at most half as common. Only about 60% of clear winners grow at all.
People follow results, but slowly. That is why "same as last time" is hard to beat within a regulation, and why the trend
online says more than who won.

## The forecast for January 2027

For the first Reg M-D majors (Atlanta, 15 January), none of which had been played. The newest one is on the site; each is kept:

- 24 December 2026, from 27 online tournaments: `scripts/meta/results/forecast-2026-12-24-atlanta.json`.
- 27 December 2026, from 32: `scripts/meta/results/forecast-2026-12-27-atlanta.json`. New in it are the Victory Road Circuit's
  challenges of 13 and 20 December (531 teams), which aren't on Limitless. The forecaster is the frozen one; it counts them
  like any other online tournament at first, which moved no Pokémon by more than about a point; see the switches below.

That Reg M-D is what they will play is an assumption from the season so far. When they have been played, this is a second
blind test, to be reported here whatever it says, for both.

**The Victory Road switches.** The Meta tab can count all teams of the challenges, only those of Day 2 (who played on after
the eight rounds of Day 1: 39 and 36 teams), or none, at one, three or six times the weight of an online tournament; six is
about a major. The forecaster stays the frozen one: a weight of three is the event given to it three times, and Day 2 is
repeated until it weighs what its whole challenge does. The page opens with Day 2 only at three
(`DEFAULT` in `victoryroad.py`; the owner's choice, 27 December), and everything on the tab follows the
switches: the pairs, the items' worth, the teams to bring, and the field that "Test against this field" and the Team Finder
play (`fieldAs` in `src/engine/teamfinder.ts`) and the opening book prepares for (`drawn` in `web/coach.js`). Teams are rated against that setting's field, with the challenges' results counted as
often as its weight says (every team's record, not only Day 2's, whose players all did well). The
forecast on record has every setting, so Atlanta will judge them all; the plain frozen forecaster is all teams at one.

How each setting would have done at the 12 Reg M-C majors (`victoryroad.py`; every major in `results/victoryroad.txt`). This
isn't blind, as the majors were known, but nothing was fitted:

| | None | All ×1 | All ×3 | All ×6 | Day 2 ×1 | Day 2 ×3 | Day 2 ×6 |
|---|---|---|---|---|---|---|---|
| Team slots right | 89.30% | 89.37% | 89.36% | 89.22% | 89.55% | 89.67% | 89.45% |
| Better than none, of 12 | | 6 | 5 | 5 | 8 | 7 | 5 |

All teams make no difference. Day 2 may help a little, but a third of a point over 12 majors, picked from six settings, can
be chance; Atlanta and the majors after it will tell.

**For rating teams they do help, a little** (`vrteams.py`, results in `results/vrteams.txt`; not blind either): at the 12 Reg
M-C majors the rank correlation between a team's rating and its result was 0.173 without the challenges' results, 0.182 with
them, 0.187 at three times the weight and 0.186 at six; three was better than none at 9 of 12.

**Do the Seniors and Juniors help?** No (`divisions.py`, results in `results/divisions.txt`; 27 December, not blind, nothing
fitted). Every major of both seasons was forecast with the younger divisions of the earlier majors left out or added, and
scored on the Masters' field alone:

| | Masters only | + Seniors | + both | + both, ×5 | Each as a major of its own |
|---|---|---|---|---|---|
| Masters team slots right, 44 majors | 89.82% | 89.80% | 89.77% | 89.33% | 89.60% |
| Better, worse | | 16, 26 | 14, 28 | 8, 34 | 12, 30 |

Counted as players like any other they are about 80 among 500 to 1,000, too few to matter; the more they count, the worse it
gets, as they play somewhat other Pokémon: a Junior field is 73% the Masters' where as many Masters drawn at random are 79%
(Seniors 78% and 81%). So the forecast stays with the Masters.

## Running it

```
python3 scripts/fetch-majors.py          # new majors into cache/ (not committed: they hold names)
python3 scripts/fetch-online.py          # new online tournaments
python3 scripts/fetch-vr.py vr-dec26-2:2026-12-20:M-D   # a Victory Road challenge: its page, last day, regulation
cd scripts/meta
python3 response.py                      # how the meta answers
python3 ../fetch-divisions.py && python3 divisions.py > results/divisions.txt   # the younger divisions
python3 vrteams.py > results/vrteams.txt           # Victory Road results in the team ratings
python3 victoryroad.py > results/victoryroad.txt   # how each Victory Road setting would have done
python3 publish.py Atlanta 2027-01-15 M-D
cd ../.. && npx tsx scripts/build-meta.ts   # web/meta.json and src/data/field/
```

`python3 onebyone.py` (in `scripts/meta`) repeats the blind test and adds majors played since; `python3 honest.py` is the
proof by damage; `python3 fit.py check` the leave-a-regulation-out check. To change the forecaster, delete `FROZEN`, and call
whatever comes out for these 16 majors not blind.

**For the engine.** `src/data/field/<format>.json` holds (in `teams`) real teams as Showdown exports: for Reg M-D 94 drawn so that
together they look like the forecast field (any number of the first ones is a fair sample), for Reg M-C and M-B the top cuts
of their majors. `views` says which teams each other setting plays, as places in `teams` followed by `more`. Majors' lists don't give natures, and none give stat points: those are the usual ones for the set.
