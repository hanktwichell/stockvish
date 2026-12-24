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
worst: 56.5%, 53.5%, 50.7%, 48.1%, 40.8% of games won. Players near one of the ten best-rated teams won 55.1%; near the
last top 8, 52.5%; near the most popular teams, 52.3%.

**What I expect from Champions:** about the same, a little worse. Forecast near 90%, ahead of all three guesses at three
events in four or more; top fifth above 54% of games and bottom fifth below 45%. If it falls well short, that is the result.
